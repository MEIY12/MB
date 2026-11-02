/**
 * Shared helpers for xerox build scripts (entries, chrome, stubs).
 *
 * Import from a script that lives in `.xerox/<host>/<slug>/`:
 *
 *   import { cma, doc, loadXerox, ref, refs, upsertEntry } from "../../../.claude/skills/xerox-page/lib/cma";
 *   const x = loadXerox(import.meta.dir);          // extract.json + assets.json + mw() lookup
 *   await upsertEntry("xh-hero", "banner", { internalName: "…", heading: "…", media: ref(x.mw(0, 0)) });
 *
 * Everything is idempotent: deterministic ids, create-or-update at the current version, then
 * publish. A failed run is simply re-run. Fields are passed un-localized; the default locale is
 * looked up once.
 *
 * Prerequisites (.env): CONTENTFUL_SPACE_ID, CONTENTFUL_ENVIRONMENT_ID (optional),
 * CONTENTFUL_MANAGEMENT_API_TOKEN. Model (content type) changes do NOT belong here: use the MCP.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { getEnvironment, getSpaceId } from "../../../../lib/contentful/env";

const spaceId = getSpaceId();
const token = process.env.CONTENTFUL_MANAGEMENT_API_TOKEN;
if (!spaceId || !token) {
  throw new Error("Missing CONTENTFUL_SPACE_ID or CONTENTFUL_MANAGEMENT_API_TOKEN in .env");
}
const base = `https://api.contentful.com/spaces/${spaceId}/environments/${getEnvironment()}`;

export type Json = Record<string, unknown>;
type Versioned = { sys: { version: number } };

/** CMA call: Bearer auth, 429 retry, `null` on 404 so callers can test for existence. */
export async function cma<T = Json>(
  path: string,
  init?: RequestInit,
  attempt = 0
): Promise<T | null> {
  const r = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/vnd.contentful.management.v1+json",
      ...init?.headers,
    },
  });
  if (r.status === 404) return null;
  if (r.status === 429 && attempt < 6) {
    await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
    return cma<T>(path, init, attempt + 1);
  }
  if (!r.ok)
    throw new Error(
      `${init?.method ?? "GET"} ${path} -> ${r.status} ${(await r.text()).slice(0, 600)}`
    );
  return r.status === 204 ? ({} as T) : ((await r.json()) as T);
}

let localeCache: string | undefined;
/** Default locale code (looked up once). */
export async function locale(): Promise<string> {
  localeCache ??=
    (await cma<{ items: { code: string; default: boolean }[] }>("/locales"))?.items.find(
      (l) => l.default
    )?.code ?? "en-US";
  return localeCache;
}

// -----------------------------------------------------------------------------
// Field value builders
// -----------------------------------------------------------------------------
export const ref = (id: string, linkType: "Entry" | "Asset" = "Entry") => ({
  sys: { type: "Link", linkType, id },
});
export const refs = (ids: string[]) => ids.map((id) => ref(id));

/** Rich text document: one paragraph per string. Pass `\n`-free strings; use several for a list-like body. */
export const doc = (...paragraphs: string[]) => ({
  nodeType: "document",
  data: {},
  content: paragraphs.map((text) => ({
    nodeType: "paragraph",
    data: {},
    content: [{ nodeType: "text", value: text, marks: [], data: {} }],
  })),
});

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// -----------------------------------------------------------------------------
// Tags (stubs are tagged `xerox-stub`)
// -----------------------------------------------------------------------------
/** Creates the tag if it does not exist. */
export async function ensureTag(id: string, name = id): Promise<void> {
  if (await cma(`/tags/${id}`)) return;
  await cma(`/tags/${id}`, {
    method: "PUT",
    body: JSON.stringify({ name, sys: { id, visibility: "public" } }),
  });
}

// -----------------------------------------------------------------------------
// Entries
// -----------------------------------------------------------------------------
/**
 * Creates or updates an entry, then publishes it (unless `publish: false`).
 * `tags`: tag ids to set (they must exist; see ensureTag). Publish failures are logged, not thrown,
 * so one bad entry doesn't hide the rest; the message names the offending field.
 */
export async function upsertEntry(
  id: string,
  contentType: string,
  fields: Json,
  opts: { publish?: boolean; tags?: string[] } = {}
): Promise<string> {
  const l = await locale();
  const localized = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { [l]: v }]));
  const existing = await cma<Versioned>(`/entries/${id}`);
  const headers: Record<string, string> = { "X-Contentful-Content-Type": contentType };
  if (existing) headers["X-Contentful-Version"] = String(existing.sys.version);
  const body: Json = { fields: localized };
  if (opts.tags) {
    body.metadata = {
      tags: opts.tags.map((t) => ({ sys: { type: "Link", linkType: "Tag", id: t } })),
    };
  }
  const saved = (await cma<Versioned>(`/entries/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(body),
  }))!;
  if (opts.publish !== false) {
    try {
      await cma(`/entries/${id}/published`, {
        method: "PUT",
        headers: { "X-Contentful-Version": String(saved.sys.version) },
      });
    } catch (e) {
      console.error(`PUBLISH FAILED ${id}: ${String(e).slice(0, 400)}`);
    }
  }
  return id;
}

/**
 * Creates an entry only if it does not exist yet; an existing entry is left untouched (returns its
 * id). Use for page/settings SHELLS that later scripts fill in: `upsertEntry` PUTs the whole entry,
 * so re-running a "create the page" script with `content: []` would wipe the sections another
 * script added. Rule of thumb: exactly one script owns a page's `content` list (via `patchEntry`),
 * and any script that creates the shell uses `ensureEntry`.
 */
export async function ensureEntry(
  id: string,
  contentType: string,
  fields: Json,
  opts: { publish?: boolean; tags?: string[] } = {}
): Promise<string> {
  if (await cma(`/entries/${id}`)) return id;
  return upsertEntry(id, contentType, fields, opts);
}

/** Merges `fields` into an existing entry (other fields kept) and publishes. For wiring pages/settings. */
export async function patchEntry(id: string, fields: Json): Promise<void> {
  const l = await locale();
  const e = await cma<Versioned & { fields: Json }>(`/entries/${id}`);
  if (!e) throw new Error(`Entry ${id} not found`);
  const merged = {
    ...e.fields,
    ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { [l]: v }])),
  };
  const saved = (await cma<Versioned>(`/entries/${id}`, {
    method: "PUT",
    headers: { "X-Contentful-Version": String(e.sys.version) },
    body: JSON.stringify({ fields: merged }),
  }))!;
  await cma(`/entries/${id}/published`, {
    method: "PUT",
    headers: { "X-Contentful-Version": String(saved.sys.version) },
  });
}

/** Removes an entry (unpublish, then delete). Only for entries a script itself created. */
export async function removeEntry(id: string): Promise<void> {
  const e = await cma<Versioned>(`/entries/${id}`);
  if (!e) return;
  let version = e.sys.version;
  const unpublished = await cma<Versioned>(`/entries/${id}/published`, {
    method: "DELETE",
    headers: { "X-Contentful-Version": String(version) },
  }).catch(() => null);
  if (unpublished) version = unpublished.sys.version;
  await cma(`/entries/${id}`, {
    method: "DELETE",
    headers: { "X-Contentful-Version": String(version) },
  });
}

// -----------------------------------------------------------------------------
// Media
// -----------------------------------------------------------------------------
/** Sets `mediaWrapper.accentColor` (used as a card/hero background color). */
export async function setAccent(mediaWrapperId: string, hex: string): Promise<void> {
  await patchEntry(mediaWrapperId, { accentColor: { id: hex, name: hex, value: hex } });
}

/** Uploads a local PNG as an asset and wraps it in a mediaWrapper; returns the wrapper id. Idempotent. */
export async function localImage(key: string, filePath: string, alt: string): Promise<string> {
  const l = await locale();
  const assetId = `xh-asset-${key}`;
  const mwId = `xh-mw-${key}`;
  if (!(await cma(`/assets/${assetId}`))) {
    const up = await fetch(`https://upload.contentful.com/spaces/${spaceId}/uploads`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/octet-stream" },
      body: readFileSync(filePath),
    });
    if (!up.ok) throw new Error(`Upload failed (${up.status}): ${await up.text()}`);
    const uploadId = ((await up.json()) as { sys: { id: string } }).sys.id;
    const created = (await cma<Versioned>(`/assets/${assetId}`, {
      method: "PUT",
      body: JSON.stringify({
        fields: {
          title: { [l]: alt },
          description: { [l]: alt },
          file: {
            [l]: {
              contentType: "image/png",
              fileName: filePath.split("/").pop(),
              uploadFrom: { sys: { type: "Link", linkType: "Upload", id: uploadId } },
            },
          },
        },
      }),
    }))!;
    await cma(`/assets/${assetId}/files/${l}/process`, {
      method: "PUT",
      headers: { "X-Contentful-Version": String(created.sys.version) },
    });
    for (let i = 0; i < 30; i++) {
      const a = await cma<Versioned & { fields: { file?: Record<string, { url?: string }> } }>(
        `/assets/${assetId}`
      );
      if (a?.fields.file?.[l]?.url) {
        await cma(`/assets/${assetId}/published`, {
          method: "PUT",
          headers: { "X-Contentful-Version": String(a.sys.version) },
        });
        break;
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  await upsertEntry(mwId, "mediaWrapper", {
    internalName: `Xerox: ${alt}`,
    image: ref(assetId, "Asset"),
    altText: alt,
  });
  return mwId;
}

// -----------------------------------------------------------------------------
// extract.json + assets.json
// -----------------------------------------------------------------------------
type Img = { src: string; rect: { x: number; y: number }; source: string; kind: string };
type Section = { rect: { y: number; h: number } };

/**
 * Loads `extract.json` and `assets.json` from the xerox folder (pass `import.meta.dir`).
 * `mwAt(n)` / `assetAt(n)` take a global index into `extract.images[]` (stable; prefer these).
 * `mw(section, n)` returns the mediaWrapper id of the nth content image (sorted top-to-bottom,
 * left-to-right) inside source section `section`; `mwBySrc(url)` looks one up by source URL.
 * `rasterMw()` is the first screenshot-art wrapper (e.g. a hero Lottie).
 */
export function loadXerox(dir: string) {
  const extract = JSON.parse(readFileSync(join(dir, "extract.json"), "utf8")) as {
    sections: Section[];
    images: Img[];
    chrome: Record<string, { text: string; href: string }[]>;
    /** Tab/accordion click-through: label, verbatim panel text, images revealed by the click. */
    interactive: {
      kind: "tab" | "disclosure";
      label: string;
      y: number;
      panelText: string;
      panelImages?: { src: string; alt: string; w: number; h: number }[];
    }[];
  };
  const assets = JSON.parse(readFileSync(join(dir, "assets.json"), "utf8")).mapping as Record<
    string,
    { assetId: string; mediaWrapperId: string }
  >;
  const mwBySrc = (src: string) => {
    const hit = assets[src];
    if (!hit) throw new Error(`No imported asset for ${src}`);
    return hit.mediaWrapperId;
  };
  const mw = (section: number, n: number) => {
    const s = extract.sections[section]?.rect;
    if (!s) throw new Error(`No section ${section}`);
    const imgs = extract.images
      .filter((m) => m.rect && m.source !== "raster" && m.rect.y >= s.y && m.rect.y < s.y + s.h)
      .sort((a, b) => a.rect.y - b.rect.y || a.rect.x - b.rect.x);
    const hit = imgs[n];
    if (!hit) throw new Error(`Section ${section} has ${imgs.length} images; wanted index ${n}`);
    return mwBySrc(hit.src);
  };
  /** Global index into `extract.images[]` (the stable way to point at a specific image). */
  const mwAt = (n: number) => mwBySrc(extract.images[n].src);
  const assetAt = (n: number) => {
    const hit = assets[extract.images[n].src];
    if (!hit) throw new Error(`No imported asset for image ${n}`);
    return (hit as { assetId: string }).assetId;
  };
  const rasterMw = () => {
    const r = extract.images.find((m) => m.source === "raster");
    if (!r) throw new Error("No raster image in extract.json");
    return mwBySrc(r.src);
  };
  return { extract, assets, mw, mwAt, assetAt, mwBySrc, rasterMw };
}
