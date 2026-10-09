/**
 * Content Preview URL Setup Script
 *
 * Creates two Content Preview configurations in the Contentful space via the
 * Management API — "Localhost" (web) and "Localhost Mobile" (the same URLs plus
 * `&channel=mobile`, which makes /api/enable-draft redirect into the phone
 * preview at /{locale}/mobile/...). Every content type is wired to the correct
 * /api/enable-draft URL (slug-based for routed content types, id-based for
 * embedded/component ones). Replaces any existing environment with the same
 * names, so it's safe to re-run whenever content types change.
 *
 * Prerequisites:
 * - Set the following environment variables in your .env file:
 *   - CONTENTFUL_SPACE_ID
 *   - CONTENTFUL_ENVIRONMENT_ID (optional, defaults to 'master')
 *   - CONTENTFUL_MANAGEMENT_API_TOKEN
 *   - CONTENTFUL_PREVIEW_SECRET
 *
 * Usage:
 *   bun run .claude/skills/setup-content-preview/setup-content-preview.ts
 */
import { CONTENT_TYPES } from "../../../lib/contentful/config";
import { getEnvironment, getSpaceId } from "../../../lib/contentful/env";

/** One preview environment per channel; `channel` is appended to the enable-draft URL. */
const PREVIEW_ENVIRONMENTS = [
  { name: "Localhost", channel: undefined },
  { name: "Localhost Mobile", channel: "mobile" },
] as const;
const LOCAL_BASE_URL = "http://localhost:3000";

const spaceId = getSpaceId();
const environmentId = getEnvironment();
const managementToken = process.env.CONTENTFUL_MANAGEMENT_API_TOKEN;
const previewSecret = process.env.CONTENTFUL_PREVIEW_SECRET;

if (!spaceId || !managementToken || !previewSecret) {
  console.error(`
╔════════════════════════════════════════════════════════════════╗
║                    Missing Configuration                       ║
╠════════════════════════════════════════════════════════════════╣
║ Please add the following to your .env file:                    ║
║                                                                ║
║   CONTENTFUL_SPACE_ID=your-space-id                            ║
║   CONTENTFUL_MANAGEMENT_API_TOKEN=CFPAT-xxx                    ║
║   CONTENTFUL_PREVIEW_SECRET=any-random-string                  ║
╚════════════════════════════════════════════════════════════════╝
`);
  process.exit(1);
}

const CMA_BASE = "https://api.contentful.com";

/** Thin wrapper around the CMA REST API — Bearer auth + JSON handling. */
async function cma<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${CMA_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${managementToken}`,
      "Content-Type": "application/vnd.contentful.management.v1+json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`CMA ${init?.method ?? "GET"} ${path} failed (${response.status}): ${body}`);
  }

  // 204 No Content (DELETE) has no body to parse.
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

type ContentTypeItem = { sys: { id: string } };
type PreviewEnvironmentItem = { sys: { id: string }; name: string };
type PreviewEnvironmentConfiguration = {
  entityId: string;
  entityType: "ContentType";
  enabled: boolean;
  example: boolean;
  url: string;
};

// Both URLs use the literal `{entry.sys.contentType.sys.id}` token (resolved by
// Contentful per-entry at preview time) rather than a hardcoded content type ID,
// so every content type in a routing group shares one identical URL string —
// this is what lets Contentful's UI group them into a single "N selected" row,
// matching Settings → Content preview.
const SLUG_BASED_URL = `${LOCAL_BASE_URL}/api/enable-draft?ctype={entry.sys.contentType.sys.id}&slug={entry.fields.slug[{locale}]}&locale={locale}&secret=${previewSecret}&timeline={timeline}`;
const ID_BASED_URL = `${LOCAL_BASE_URL}/api/enable-draft?ctype={entry.sys.contentType.sys.id}&id={entry.sys.id}&locale={locale}&secret=${previewSecret}&timeline={timeline}`;

/** Picks the shared preview URL for one content type, per its routing style. */
function buildPreviewUrl(contentTypeId: string, channel?: string): string {
  const prefix = CONTENT_TYPES[contentTypeId]?.prefix;
  const isRouted = prefix !== undefined && prefix !== "/component";
  const url = isRouted ? SLUG_BASED_URL : ID_BASED_URL;

  // Same string for every content type in a channel, so Contentful still groups them.
  return channel ? `${url}&channel=${channel}` : url;
}

async function main() {
  // 1. Discover every content type in the space/environment.
  const { items: contentTypes } = await cma<{ items: ContentTypeItem[] }>(
    `/spaces/${spaceId}/environments/${environmentId}/content_types?limit=1000`
  );

  // 2. Replace any existing preview environments with our names (space-level resource).
  const { items: existing } = await cma<{ items: PreviewEnvironmentItem[] }>(
    `/spaces/${spaceId}/preview_environments`
  );
  const ourNames = PREVIEW_ENVIRONMENTS.map((e) => e.name) as string[];

  for (const env of existing.filter((e) => ourNames.includes(e.name))) {
    await cma(`/spaces/${spaceId}/preview_environments/${env.sys.id}`, { method: "DELETE" });
  }

  // 3. Create one preview environment per channel, all configurations in one call each.
  let slugBased = 0;
  let idBased = 0;
  for (const { name, channel } of PREVIEW_ENVIRONMENTS) {
    const configurations: PreviewEnvironmentConfiguration[] = contentTypes.map(({ sys }) => ({
      entityId: sys.id,
      entityType: "ContentType",
      enabled: true,
      example: false,
      url: buildPreviewUrl(sys.id, channel),
    }));

    slugBased = configurations.filter((c) => c.url.includes("&slug=")).length;
    idBased = configurations.length - slugBased;

    await cma(`/spaces/${spaceId}/preview_environments`, {
      method: "POST",
      body: JSON.stringify({ name, configurations }),
    });
  }

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║              Content Preview Setup Complete                    ║
╠════════════════════════════════════════════════════════════════╣
║ Preview environments: ${ourNames.join(", ").padEnd(40)} ║
║ Slug-based URLs:  ${String(slugBased).padEnd(46)} ║
║ Id-based URLs:    ${String(idBased).padEnd(46)} ║
╚════════════════════════════════════════════════════════════════╝
`);
}

main().catch((error: Error) => {
  console.error("Content Preview setup failed:", error.message);
  process.exit(1);
});
