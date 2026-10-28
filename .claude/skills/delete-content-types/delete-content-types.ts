/**
 * Content Type Deletion Script
 *
 * One-off, destructive cleanup for a Contentful space: deletes content type
 * definitions, optionally scoped to a single content type. Not part of the
 * `setup-demo-space` chain — this is for resetting a space's content model
 * from scratch, run directly by whoever needs it.
 *
 * The CMA refuses to delete a content type while any entries of that type
 * still exist (published, draft, or archived). This script checks for that
 * up front per content type and skips (reports, doesn't abort) any that
 * still have entries — run `delete-content --content-type=<id>` first.
 *
 * Prerequisites:
 * - Set the following environment variables in your .env file:
 *   - CONTENTFUL_SPACE_ID
 *   - CONTENTFUL_MANAGEMENT_API_TOKEN
 *   - CONTENTFUL_ENVIRONMENT_ID (optional, defaults to 'master')
 *
 * Usage:
 *   bun run .claude/skills/delete-content-types/delete-content-types.ts [options]
 *
 * Options:
 *   --content-type=<id>   Only delete this content type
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
const skipConfirm = process.argv.includes("--yes");
const dryRun = process.argv.includes("--dry-run");

const CMA_BASE = "https://api.contentful.com";
const MAX_RETRIES = 5;
const RETRY_BACKOFF_MS = [1000, 2000, 4000, 8000, 16000];

type Sys = { id: string; publishedVersion?: number };
type ContentTypeItem = { sys: Sys; name: string };
type Collection<T> = { total: number; items: T[] };

/** Thin wrapper around the CMA REST API — Bearer auth + JSON handling, with a fixed backoff retry on 429. */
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

/** Number of entries (any state) of a given content type — the CMA blocks deleting a type while any remain. */
async function entryCountForType(contentTypeId: string): Promise<number> {
  const query = new URLSearchParams({ limit: "1", content_type: contentTypeId });
  const page = await cma<Collection<unknown>>(
    `/spaces/${spaceId}/environments/${environmentId}/entries?${query}`
  );
  return page.total;
}

/** Fetches every content type in scope (all, or the one named by --content-type). */
async function listContentTypes(): Promise<ContentTypeItem[]> {
  if (contentTypeFilter) {
    try {
      const item = await cma<ContentTypeItem>(
        `/spaces/${spaceId}/environments/${environmentId}/content_types/${contentTypeFilter}`
      );
      return [item];
    } catch {
      return [];
    }
  }

  const items: ContentTypeItem[] = [];
  let skip = 0;
  while (true) {
    const page = await cma<Collection<ContentTypeItem>>(
      `/spaces/${spaceId}/environments/${environmentId}/content_types?limit=100&skip=${skip}`
    );
    items.push(...page.items);
    skip += page.items.length;
    if (skip >= page.total || page.items.length === 0) break;
  }
  return items;
}

async function main() {
  const candidates = await listContentTypes();

  if (candidates.length === 0) {
    console.log(
      contentTypeFilter
        ? `Content type "${contentTypeFilter}" not found.`
        : "No content types found."
    );
    return;
  }

  // Check for lingering entries up front, so the confirmation banner (and
  // the actual run) only count types that can actually be deleted.
  const blocked: { id: string; count: number }[] = [];
  const deletable: ContentTypeItem[] = [];
  for (const type of candidates) {
    const count = await entryCountForType(type.sys.id);
    if (count > 0) {
      blocked.push({ id: type.sys.id, count });
    } else {
      deletable.push(type);
    }
  }

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║                  ⚠  DESTRUCTIVE OPERATION  ⚠                    ║
╠════════════════════════════════════════════════════════════════╣
║ Space ID:        ${spaceId.padEnd(46)} ║
║ Environment:     ${environmentId.padEnd(46)} ║
║ To delete:       ${String(deletable.length).padEnd(46)} ║
║ Blocked:         ${String(blocked.length).padEnd(46)} ║
╠════════════════════════════════════════════════════════════════╣
║ This is irreversible. Deleted content types cannot be          ║
║ restored via the API.                                           ║
╚════════════════════════════════════════════════════════════════╝
`);

  if (blocked.length > 0) {
    console.log("Blocked (entries still exist — run delete-content first):");
    for (const { id, count } of blocked) {
      console.log(`  ⚠ ${id}: ${count} entr${count === 1 ? "y" : "ies"} remaining`);
      console.log(
        `    bun run .claude/skills/delete-content/delete-content.ts --content-type=${id}`
      );
    }
  }

  if (deletable.length === 0) {
    console.log("Nothing deletable.");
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

  let deleted = 0;
  for (const type of deletable) {
    const basePath = `/spaces/${spaceId}/environments/${environmentId}/content_types/${type.sys.id}`;
    try {
      if (type.sys.publishedVersion) {
        await cma(`${basePath}/published`, { method: "DELETE" });
      }
      await cma(basePath, { method: "DELETE" });
      deleted++;
      console.log(`  ✓ Deleted "${type.name}" (${type.sys.id})`);
    } catch (error) {
      console.warn(
        `  ⚠ Failed to delete "${type.name}" (${type.sys.id}): ${(error as Error).message}`
      );
    }
  }

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║                      Deletion Complete                          ║
╠════════════════════════════════════════════════════════════════╣
║ Content types deleted:  ${String(deleted).padEnd(39)} ║
╚════════════════════════════════════════════════════════════════╝
`);
}

main().catch((error: Error) => {
  console.error("Content type deletion failed:", error.message);
  process.exit(1);
});
