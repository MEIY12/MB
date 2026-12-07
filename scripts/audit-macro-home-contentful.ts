/**
 * Verifies Macro home `uniquePage` and nested entries resolve in CPA (no stub-only sections).
 * Run: bun run scripts/audit-macro-home-contentful.ts
 */
import type { Entry } from "contentful";

import { getClient } from "../lib/contentful/client";
import { MACRO_HOME_SLUG } from "../lib/macro-home/content";
import { macroHomeContent } from "../lib/macro-home/content";
import {
  MACRO_COLLECTION_ACCESOS,
  MACRO_COLLECTION_BENEFITS,
  MACRO_COLLECTION_EMPRESA,
  MACRO_COLLECTION_OFFERS,
  MACRO_COLLECTION_SEGMENT,
  MACRO_COLLECTION_VCARDS,
  MACRO_PAGE_ENTRY_ID,
} from "../lib/macro-home/contentful-constants";
import { macroHomeLayoutFingerprint, mapMacroHomePage } from "../lib/macro-home/contentful-map";

const REQUIRED_COLLECTIONS = [
  MACRO_COLLECTION_OFFERS,
  MACRO_COLLECTION_SEGMENT,
  MACRO_COLLECTION_ACCESOS,
  MACRO_COLLECTION_BENEFITS,
  MACRO_COLLECTION_EMPRESA,
  MACRO_COLLECTION_VCARDS,
];

function isResolved(entry: unknown): entry is Entry {
  return Boolean(
    entry &&
    typeof entry === "object" &&
    "sys" in entry &&
    "fields" in entry &&
    (entry as Entry).fields
  );
}

function countByType(page: Entry, type: string): number {
  const items: Entry[] = [];
  const walk = (e: Entry) => {
    if (e.sys?.contentType?.sys?.id === type) items.push(e);
    const fields = e.fields as Record<string, unknown>;
    for (const value of Object.values(fields)) {
      if (Array.isArray(value)) {
        for (const v of value) {
          if (isResolved(v)) walk(v);
        }
      }
    }
  };
  walk(page);
  return items.length;
}

async function main() {
  const client = getClient(true);
  const res = await client.getEntries({
    "sys.id": MACRO_PAGE_ENTRY_ID,
    limit: 1,
    include: 10,
  });
  const page = res.items[0] as Entry | undefined;
  if (!page) {
    console.error(
      `✗ uniquePage ${MACRO_PAGE_ENTRY_ID} not found — run seed-macro-home-contentful.ts`
    );
    process.exit(1);
  }

  const fields = page.fields as { slug?: string; hero?: unknown[]; content?: unknown[] };
  if (fields.slug !== MACRO_HOME_SLUG) {
    console.warn(`⚠ slug is "${fields.slug}", expected ${MACRO_HOME_SLUG}`);
  }

  const hero = fields.hero ?? [];
  const content = fields.content ?? [];
  const heroResolved = hero.filter(isResolved).length;
  const contentResolved = content.filter(isResolved).length;

  console.log(`\nPage: ${MACRO_PAGE_ENTRY_ID} (${fields.slug})`);
  console.log(`Hero banners: ${heroResolved}/${hero.length} resolved`);
  console.log(`Content blocks: ${contentResolved}/${content.length} resolved`);

  if (heroResolved < 1) {
    console.error("✗ No resolved hero banners — run scripts/seed-macro-home-contentful.ts");
  }

  const collections = content.filter(isResolved) as Entry[];
  for (const name of REQUIRED_COLLECTIONS) {
    const found = collections.find(
      (c) => (c.fields as { internalName?: string }).internalName === name
    );
    if (!found) {
      console.error(`✗ Missing collection: ${name}`);
    } else {
      const items = (found.fields as { items?: unknown[] }).items ?? [];
      const n = items.filter(isResolved).length;
      console.log(`✓ ${name}: ${n} items resolved`);
    }
  }

  console.log(
    `\nNested entries — banner: ${countByType(page, "banner")}, callToAction: ${countByType(page, "callToAction")}, link: ${countByType(page, "link")}`
  );

  const vm = mapMacroHomePage(page, macroHomeContent);
  const missingPreview = vm.contentSections.filter((s) => {
    if ("collection" in s && s.collection) return true;
    if (s.kind === "heading" || s.kind === "wide-banner" || s.kind === "module")
      return Boolean(s.preview?.sys?.id || s.entry);
    return true;
  });

  const layout = macroHomeLayoutFingerprint(page);
  console.log(`\nLayout fingerprint: ${layout.slice(0, 80)}…`);
  console.log(
    `Slides mapped: ${vm.slides.length} (preview ids: ${vm.slides.filter((s) => s.preview?.sys?.id).length})`
  );

  const untaggedSlides = vm.slides.filter((s) => !s.preview?.sys?.id).length;
  if (untaggedSlides > 0) {
    console.warn(
      `⚠ ${untaggedSlides} hero slides lack Contentful preview ids (inspector won't attach)`
    );
  }

  if (heroResolved >= 1 && contentResolved >= 5) {
    console.log("\n✓ Macro home is CPA-backed for live preview.\n");
  } else {
    console.error("\n✗ Incomplete CPA tree — run: bun run scripts/seed-macro-home-contentful.ts\n");
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
