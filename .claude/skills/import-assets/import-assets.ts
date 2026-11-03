/**
 * Import Assets Script
 *
 * Reads `extract.json` (from extract-page), uploads every `content` and `logo`
 * image to Contentful as an asset, then wraps each in a published `mediaWrapper`
 * entry (internalName, altText, caption when ≤50 chars; focalPoint left empty).
 * Writes `assets.json` next to extract.json mapping source URL → asset / entry IDs
 * for the later page-building step.
 *
 * Idempotent and non-destructive: asset and entry IDs are derived from a hash of
 * the source URL, and anything that already exists is reused, never overwritten.
 *
 * Prerequisites (.env): CONTENTFUL_SPACE_ID, CONTENTFUL_ENVIRONMENT_ID (optional),
 * CONTENTFUL_MANAGEMENT_API_TOKEN
 *
 * Usage:
 *   bun run .claude/skills/import-assets/import-assets.ts <extract.json | its folder>
 */
import { createHash } from "node:crypto";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { getEnvironment, getSpaceId } from "../../../lib/contentful/env";

const spaceId = getSpaceId();
const environmentId = getEnvironment();
const managementToken = process.env.CONTENTFUL_MANAGEMENT_API_TOKEN;

if (!spaceId || !managementToken) {
  console.error("Missing CONTENTFUL_SPACE_ID or CONTENTFUL_MANAGEMENT_API_TOKEN in .env");
  process.exit(1);
}

const input = process.argv[2];
if (!input) {
  console.error(
    "Usage: bun run .claude/skills/import-assets/import-assets.ts <extract.json | folder>"
  );
  process.exit(1);
}
const extractPath = statSync(input).isDirectory() ? join(input, "extract.json") : input;
const extract = JSON.parse(readFileSync(extractPath, "utf8")) as {
  url: string;
  images: { src: string; alt: string; kind: string; caption?: string }[];
};
const pageSlug = basename(dirname(extractPath));

const CMA_BASE = "https://api.contentful.com";
const envPath = `/spaces/${spaceId}/environments/${environmentId}`;

type Sys = { sys: { version: number } };

/** CMA wrapper: Bearer auth, 429 retry, and `null` for 404 so callers can check existence. */
async function cma<T>(path: string, init?: RequestInit, attempt = 0): Promise<T | null> {
  const response = await fetch(`${CMA_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${managementToken}`,
      "Content-Type": "application/vnd.contentful.management.v1+json",
      ...init?.headers,
    },
  });
  if (response.status === 404) return null;
  if (response.status === 429 && attempt < 5) {
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    return cma<T>(path, init, attempt + 1);
  }
  if (!response.ok) {
    throw new Error(
      `CMA ${init?.method ?? "GET"} ${path} failed (${response.status}): ${await response.text()}`
    );
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
};

/** Content type from a HEAD request, falling back to the file extension. */
async function contentTypeOf(src: string): Promise<string> {
  try {
    const head = await fetch(src, { method: "HEAD" });
    const type = head.headers.get("content-type")?.split(";")[0];
    if (head.ok && type?.startsWith("image/")) return type;
  } catch {}
  const ext = new URL(src).pathname.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXT[ext] ?? "image/jpeg";
}

/** Uploads a local file via the Upload API and returns the upload id. */
async function uploadLocal(fileSrc: string): Promise<string> {
  const response = await fetch(`https://upload.contentful.com/spaces/${spaceId}/uploads`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${managementToken}`,
      "Content-Type": "application/octet-stream",
    },
    body: readFileSync(new URL(fileSrc)),
  });
  if (!response.ok) throw new Error(`Upload failed (${response.status}): ${await response.text()}`);
  return ((await response.json()) as { sys: { id: string } }).sys.id;
}

const locales = await cma<{ items: { code: string; default: boolean }[] }>(`${envPath}/locales`);
const locale = locales?.items.find((l) => l.default)?.code ?? "en-US";
const loc = <T>(value: T) => ({ [locale]: value });

/** Creates, processes and publishes one asset; returns true if newly created. */
async function ensureAsset(
  id: string,
  src: string,
  title: string,
  description: string
): Promise<boolean> {
  if (await cma(`${envPath}/assets/${id}`)) return false;

  const fileName = decodeURIComponent(basename(new URL(src).pathname)) || `${id}.jpg`;
  // `file:` srcs are local rasters from extract-page (Lottie/canvas/SVG art): push the bytes
  // through the Upload API and reference the upload; remote srcs let Contentful fetch the URL.
  const file = src.startsWith("file:")
    ? {
        // by extension: rasters are png, inline (data:) images keep their own type
        contentType:
          { svg: "image/svg+xml", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif" }[
            fileName.split(".").pop() ?? ""
          ] ?? "image/png",
        fileName,
        uploadFrom: { sys: { type: "Link", linkType: "Upload", id: await uploadLocal(src) } },
      }
    : { contentType: await contentTypeOf(src), fileName, upload: src };
  const created = await cma<Sys>(`${envPath}/assets/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      fields: { title: loc(title), description: loc(description), file: loc(file) },
    }),
  });
  await cma(`${envPath}/assets/${id}/files/${locale}/process`, {
    method: "PUT",
    headers: { "X-Contentful-Version": String(created!.sys.version) },
  });

  // Processing is async; poll until the file has a CDN url.
  for (let i = 0; i < 30; i++) {
    const asset = await cma<Sys & { fields: { file?: Record<string, { url?: string }> } }>(
      `${envPath}/assets/${id}`
    );
    if (asset?.fields.file?.[locale]?.url) {
      await cma(`${envPath}/assets/${id}/published`, {
        method: "PUT",
        headers: { "X-Contentful-Version": String(asset.sys.version) },
      });
      return true;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Asset ${id} (${src}) did not finish processing in 30s`);
}

/** Creates and publishes one mediaWrapper entry; returns true if newly created. */
async function ensureWrapper(id: string, fields: Record<string, unknown>): Promise<boolean> {
  if (await cma(`${envPath}/entries/${id}`)) return false;
  const created = await cma<Sys>(`${envPath}/entries/${id}`, {
    method: "PUT",
    headers: { "X-Contentful-Content-Type": "mediaWrapper" },
    body: JSON.stringify({ fields }),
  });
  await cma(`${envPath}/entries/${id}/published`, {
    method: "PUT",
    headers: { "X-Contentful-Version": String(created!.sys.version) },
  });
  return true;
}

const wanted = extract.images.filter((i) => i.kind === "content" || i.kind === "logo");
const mapping: Record<
  string,
  { assetId: string; mediaWrapperId: string; kind: string; reused: boolean }
> = {};
const notes: string[] = [];

for (const img of wanted) {
  const hash = createHash("sha1").update(img.src).digest("hex").slice(0, 20);
  const assetId = `xerox-${hash}`;
  const wrapperId = `xerox-mw-${hash}`;
  const label = img.alt || decodeURIComponent(basename(new URL(img.src).pathname));

  try {
    const assetNew = await ensureAsset(assetId, img.src, label, img.alt);
    const fields: Record<string, unknown> = {
      internalName: loc(`Xerox: ${pageSlug} – ${label}`.slice(0, 248) + ` ·${hash.slice(0, 6)}`),
      image: loc({ sys: { type: "Link", linkType: "Asset", id: assetId } }),
      textOverlay: loc("Align left"),
    };
    if (img.alt) fields.altText = loc(img.alt.slice(0, 150));
    if (img.caption) {
      if (img.caption.length <= 50) fields.caption = loc(img.caption);
      else notes.push(`caption too long (>50), dropped: ${img.src}`);
    }
    const wrapperNew = await ensureWrapper(wrapperId, fields);
    mapping[img.src] = {
      assetId,
      mediaWrapperId: wrapperId,
      kind: img.kind,
      reused: !assetNew && !wrapperNew,
    };
    console.log(`${assetNew || wrapperNew ? "created" : "reused "} ${label}`);
  } catch (error) {
    notes.push(`FAILED ${img.src}: ${(error as Error).message}`);
    console.error(`failed  ${label}`);
  }
}

writeFileSync(
  join(dirname(extractPath), "assets.json"),
  JSON.stringify({ locale, mapping, notes }, null, 2)
);
const skipped = extract.images.length - wanted.length;
console.log(
  `\n${Object.keys(mapping).length}/${wanted.length} imported, ${skipped} skipped by extract-page, ${notes.length} notes`
);
notes.forEach((n) => console.log(`  - ${n}`));
