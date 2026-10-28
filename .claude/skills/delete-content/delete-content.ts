/**
 * Content Deletion Script
 *
 * One-off, destructive cleanup for a Contentful space: deletes entries
 * and/or assets, optionally scoped to a single content type (entries only)
 * or to just one kind. Not part of the `setup-demo-space` chain — this is
 * for clearing a space between demos or before a content-model change, run
 * directly by whoever needs it.
 *
 * Every entry/asset is unpublished (if published) and then deleted. Unlike
 * the provisioning skills, this script makes one request per item (plus an
 * unpublish for published items), so it's far more likely to hit the
 * Management API's rate limit — the shared `cma()` helper below retries on
 * 429 with a fixed backoff.
 *
 * Prerequisites:
 * - Set the following environment variables in your .env file:
 *   - CONTENTFUL_SPACE_ID
 *   - CONTENTFUL_MANAGEMENT_API_TOKEN
 *   - CONTENTFUL_ENVIRONMENT_ID (optional, defaults to 'master')
 *
 * Usage:
 *   bun run .claude/skills/delete-content/delete-content.ts [options]
 *
 * Options:
 *   --content-type=<id>   Only delete entries of this content type (entries only, not assets)
 *   --entries-only        Skip assets
 *   --assets-only         Skip entries
 *   --yes                 Skip the interactive "type DELETE to confirm" prompt
 *   --dry-run             Print the confirmation banner and exit without deleting
 */
import { getEnvironment, getSpaceId } from "../../../lib/contentful/env";

const spaceId = getSpaceId();
const environmentId = getEnvironment();
const managementToken = process.env.CONTENTFUL_MANAGEMENT_API_TOKEN;

if (!spaceId || !managementToken) {
  console.error(`
╔════════════════════════════════════════════════════════════════╗
║                    Missing Configuration                       ║
╠════════════════════════════════════════════════════════════════╣
║ Please add the following to your .env file:                    ║
║                                                                ║
║   CONTENTFUL_SPACE_ID=your-space-id                            ║
║   CONTENTFUL_MANAGEMENT_API_TOKEN=CFPAT-xxx                    ║
╚════════════════════════════════════════════════════════════════╝
`);
  process.exit(1);
}

const contentTypeArg = process.argv.find((arg) => arg.startsWith("--content-type="));
const contentTypeFilter = contentTypeArg?.slice("--content-type=".length);
const entriesOnly = process.argv.includes("--entries-only");
const assetsOnly = process.argv.includes("--assets-only");
const skipConfirm = process.argv.includes("--yes");
const dryRun = process.argv.includes("--dry-run");

if (entriesOnly && assetsOnly) {
  console.error("✗ --entries-only and --assets-only are mutually exclusive.");
  process.exit(1);
}
if (contentTypeFilter && assetsOnly) {
  console.error(
    "✗ --content-type only applies to entries — it can't be combined with --assets-only."
  );
  process.exit(1);
}

const deleteEntries = !assetsOnly;
const deleteAssets = !entriesOnly;

const CMA_BASE = "https://api.contentful.com";
const MAX_RETRIES = 5;
const RETRY_BACKOFF_MS = [1000, 2000, 4000, 8000, 16000];

type SysWithPublish = { id: string; publishedVersion?: number };
type Collection<T> = { total: number; items: T[] };

/**
 * Thin wrapper around the CMA REST API — Bearer auth + JSON handling, with
 * a fixed backoff retry on 429. Bulk delete makes far more requests than the
 * provisioning scripts, so unlike those, this one needs to survive a rate
 * limit instead of just failing outright.
 */
async function cma<T>(path: string, init?: RequestInit, attempt = 0): Promise<T> {
  const response = await fetch(`${CMA_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${managementToken}`,
      "Content-Type": "application/vnd.contentful.management.v1+json",
      ...init?.headers,
    },
  });

  if (response.status === 429 && attempt < MAX_RETRIES) {
    await new Promise((r) => setTimeout(r, RETRY_BACKOFF_MS[attempt]));
    return cma<T>(path, init, attempt + 1);
  }

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`CMA ${init?.method ?? "GET"} ${path} failed (${response.status}): ${body}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

/** Reads `.total` for whatever's in scope, via a limit=1 request — used for the confirmation banner. */
async function countItems(kind: "entries" | "assets", contentType?: string): Promise<number> {
  const query = new URLSearchParams({ limit: "1" });
  if (contentType) query.set("content_type", contentType);
  const page = await cma<Collection<unknown>>(
    `/spaces/${spaceId}/environments/${environmentId}/${kind}?${query}`
  );
  return page.total;
}

/**
 * Deletes every entry or asset in scope. Unpublishes first when published
 * (the CMA refuses to delete a published item outright).
 *
 * Always re-queries skip=0: items disappear as they're deleted, so
 * incrementing skip across requests would skip over survivors. Re-querying
 * the first page each time is simpler and avoids that pagination drift.
 */
async function deleteAll(kind: "entries" | "assets", contentType?: string): Promise<number> {
  let deleted = 0;

  while (true) {
    const query = new URLSearchParams({ limit: "100" });
    if (contentType) query.set("content_type", contentType);
    const page = await cma<Collection<{ sys: SysWithPublish }>>(
      `/spaces/${spaceId}/environments/${environmentId}/${kind}?${query}`
    );
    if (page.items.length === 0) break;

    let deletedThisRound = 0;
    for (const item of page.items) {
      const basePath = `/spaces/${spaceId}/environments/${environmentId}/${kind}/${item.sys.id}`;
      try {
        if (item.sys.publishedVersion) {
          await cma(`${basePath}/published`, { method: "DELETE" });
        }
        await cma(basePath, { method: "DELETE" });
        deleted++;
        deletedThisRound++;
        if (deleted % 25 === 0) console.log(`  …deleted ${deleted} ${kind}`);
      } catch (error) {
        console.warn(
          `  ⚠ Failed to delete ${kind.slice(0, -1)} ${item.sys.id}: ${(error as Error).message}`
        );
      }
    }

    // A whole page that deleted nothing means every remaining item is stuck
    // (e.g. permissions) — stop instead of looping forever.
    if (deletedThisRound === 0) {
      throw new Error(`${page.items.length} ${kind} remain but none could be deleted`);
    }
  }

  return deleted;
}

async function main() {
  const scopeLabel = [
    deleteEntries
      ? contentTypeFilter
        ? `entries (${contentTypeFilter})`
        : "entries (all types)"
      : null,
    deleteAssets ? "assets" : null,
  ]
    .filter(Boolean)
    .join(" + ");

  const entryCount = deleteEntries ? await countItems("entries", contentTypeFilter) : 0;
  const assetCount = deleteAssets ? await countItems("assets") : 0;

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║                  ⚠  DESTRUCTIVE OPERATION  ⚠                    ║
╠════════════════════════════════════════════════════════════════╣
║ Space ID:      ${spaceId.padEnd(48)} ║
║ Environment:   ${environmentId.padEnd(48)} ║
║ Scope:         ${scopeLabel.padEnd(48)} ║
║ Entries:       ${String(entryCount).padEnd(48)} ║
║ Assets:        ${String(assetCount).padEnd(48)} ║
╠════════════════════════════════════════════════════════════════╣
║ This is irreversible. Deleted entries and assets cannot be      ║
║ restored via the API.                                           ║
╚════════════════════════════════════════════════════════════════╝
`);

  if (entryCount === 0 && assetCount === 0) {
    console.log("Nothing to delete.");
    return;
  }

  if (dryRun) {
    console.log("Dry run — nothing deleted.");
    return;
  }

  if (!skipConfirm) {
    const answer = prompt('Type "DELETE" to confirm, or anything else to cancel:');
    if (answer !== "DELETE") {
      console.log("Cancelled.");
      return;
    }
  }

  let deletedEntries = 0;
  let deletedAssets = 0;

  if (deleteEntries) {
    console.log("Deleting entries…");
    deletedEntries = await deleteAll("entries", contentTypeFilter);
  }
  if (deleteAssets) {
    console.log("Deleting assets…");
    deletedAssets = await deleteAll("assets");
  }

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║                      Deletion Complete                          ║
╠════════════════════════════════════════════════════════════════╣
║ Entries deleted:  ${String(deletedEntries).padEnd(45)} ║
║ Assets deleted:   ${String(deletedAssets).padEnd(45)} ║
╚════════════════════════════════════════════════════════════════╝
`);
}

main().catch((error: Error) => {
  console.error("Content deletion failed:", error.message);
  process.exit(1);
});
