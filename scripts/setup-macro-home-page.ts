/**
 * Creates the Banco Macro marketing home (slug home-page) for live preview.
 * Run: bun run scripts/setup-macro-home-page.ts
 */
import { upsertEntry } from "../.claude/skills/xerox-page/lib/cma";
import { MACRO_HOME_SLUG } from "../lib/macro-home/content";
import {
  MACRO_PAGE_ENTRY_ID,
  MACRO_PAGE_INTERNAL_NAME,
} from "../lib/macro-home/contentful-constants";

async function main() {
  await upsertEntry(MACRO_PAGE_ENTRY_ID, "uniquePage", {
    internalName: MACRO_PAGE_INTERNAL_NAME,
    title: "Banco Macro",
    slug: MACRO_HOME_SLUG,
    content: [],
  });

  console.log("\n✓ uniquePage published: slug=home-page (preview → /en-US/home-page)\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
