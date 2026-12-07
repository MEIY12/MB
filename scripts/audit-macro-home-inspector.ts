/**
 * Lists Macro home UI slices that would not receive Contentful inspector tags.
 * Run after audit-macro-home-contentful.ts (needs full CPA page).
 */
import type { Entry } from "contentful";

import { getClient } from "../lib/contentful/client";
import { macroHomeContent } from "../lib/macro-home/content";
import { MACRO_PAGE_ENTRY_ID } from "../lib/macro-home/contentful-constants";
import { mapMacroHomePage } from "../lib/macro-home/contentful-map";

function missingPreviewIds(vm: ReturnType<typeof mapMacroHomePage>): string[] {
  const issues: string[] = [];

  for (const s of vm.slides) {
    if (!s.preview?.sys?.id) issues.push("hero slide (banner)");
    if (!s.cta.linkPreview?.sys?.id) issues.push(`hero slide CTA link (${s.cta.label})`);
  }

  for (const section of vm.contentSections) {
    if ("collection" in section && section.collection && !section.collection.sys.id) {
      issues.push(`collection ${section.kind}`);
    }
    switch (section.kind) {
      case "offers":
        for (const c of section.cards) {
          if (!c.preview?.sys?.id) issues.push(`offer card ${c.title}`);
          if (!c.cta.linkPreview?.sys?.id) issues.push(`offer CTA ${c.title}`);
        }
        break;
      case "segment":
        for (const b of section.banners) {
          if (!b.preview?.sys?.id) issues.push(`segment ${b.title}`);
          if (!b.cta.linkPreview?.sys?.id) issues.push(`segment CTA ${b.title}`);
        }
        break;
      case "accesos":
        for (const a of section.items) {
          if (!a.preview?.sys?.id) issues.push(`acceso ${a.label}`);
          if (!a.cta.linkPreview?.sys?.id) issues.push(`acceso link ${a.label}`);
        }
        break;
      case "benefits":
        for (const b of section.items) {
          if (!b.preview?.sys?.id) issues.push(`benefit ${b.title}`);
          if (!b.cta.linkPreview?.sys?.id) issues.push(`benefit CTA ${b.title}`);
        }
        break;
      case "empresa":
        if (!section.module.preview?.sys?.id) issues.push("empresa module");
        if (!section.module.cta.linkPreview?.sys?.id) issues.push("empresa module CTA");
        for (const c of section.cards) {
          if (!c.preview?.sys?.id) issues.push(`empresa card ${c.title}`);
        }
        break;
      case "heading":
        if (!section.preview?.sys?.id) issues.push(`heading ${section.text.slice(0, 40)}`);
        break;
      case "wide-banner":
        if (!section.banner.preview?.sys?.id) issues.push("wide security banner");
        if (!section.banner.cta.linkPreview?.sys?.id) issues.push("wide banner CTA");
        break;
      case "module":
        if (!section.module.preview?.sys?.id) issues.push("cultura module");
        if (!section.module.cta.linkPreview?.sys?.id) issues.push("cultura module CTA");
        break;
      case "vcards":
        for (const v of section.items) {
          if (!v.preview?.sys?.id) issues.push(`vcard ${v.title}`);
          if (v.cta.label && !v.cta.linkPreview?.sys?.id) issues.push(`vcard CTA ${v.title}`);
        }
        break;
      default:
        break;
    }
  }

  return issues;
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
    console.error("Page entry missing");
    process.exit(1);
  }

  const vm = mapMacroHomePage(page, macroHomeContent);
  const issues = missingPreviewIds(vm);

  if (issues.length === 0) {
    console.log(
      "\n✓ All Macro home slices have inspector entry ids (heading, body, media, link labels).\n"
    );
    return;
  }

  console.error(`\n✗ ${issues.length} inspector gaps:\n`);
  for (const i of issues) console.error(`  - ${i}`);
  console.error("");
  process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
