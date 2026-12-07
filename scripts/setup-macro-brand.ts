/**
 * Rebrand this space from the SETF fork defaults to Banco Macro (chrome + settings).
 * Run: bun run scripts/setup-macro-brand.ts
 */
import { patchEntry, ref, upsertEntry } from "../.claude/skills/xerox-page/lib/cma";
import { MACRO_HOME_SLUG } from "../lib/macro-home/content";
import {
  MACRO_PAGE_ENTRY_ID,
  MACRO_PAGE_INTERNAL_NAME,
} from "../lib/macro-home/contentful-constants";

const GLOBAL_SETTINGS_ID = "4f6rYZZMLyEUDslQdlKpgG";

const HOME_PAGE_ID = MACRO_PAGE_ENTRY_ID;
const SITE_NAME = "Banco Macro";

async function main() {
  const navLinks = [
    { id: "macro-link-personas", label: "Personas", href: "https://www.macro.com.ar/personas" },
    { id: "macro-link-empresas", label: "Empresas", href: "https://www.macro.com.ar/empresas" },
    { id: "macro-link-selecta", label: "Selecta", href: "https://www.macro.com.ar/selecta" },
    {
      id: "macro-link-beneficios",
      label: "Beneficios",
      href: "https://www.macro.com.ar/macrobeneficios",
    },
    { id: "macro-link-conocenos", label: "Conocenos", href: "https://www.macro.com.ar/conocenos" },
  ] as const;

  for (const link of navLinks) {
    await upsertEntry(link.id, "link", {
      internalName: `Macro – ${link.label}`,
      label: link.label,
      urlTarget: link.href,
    });
  }

  const navItems = [
    { id: "macro-nav-personas", linkId: "macro-link-personas", label: "Personas" },
    { id: "macro-nav-empresas", linkId: "macro-link-empresas", label: "Empresas" },
    { id: "macro-nav-selecta", linkId: "macro-link-selecta", label: "Selecta" },
    { id: "macro-nav-beneficios", linkId: "macro-link-beneficios", label: "Beneficios" },
    { id: "macro-nav-conocenos", linkId: "macro-link-conocenos", label: "Conocenos" },
  ] as const;

  for (const item of navItems) {
    await upsertEntry(item.id, "navigationItem", {
      internalName: `Macro Nav – ${item.label}`,
      label: item.label,
      target: ref(item.linkId),
    });
  }

  await patchEntry(GLOBAL_SETTINGS_ID, {
    internalName: "Banco Macro – Global Settings",
    siteName: SITE_NAME,
    domain: "https://www.macro.com.ar/",
    primaryNavigation: navItems.map((item) => ref(item.id)),
    secondaryNavigation: [],
    footerNavigation: navItems.map((item) => ref(item.id)),
    announcement: [],
  });

  await patchEntry(HOME_PAGE_ID, {
    internalName: MACRO_PAGE_INTERNAL_NAME,
    title: "Banco Macro",
    slug: MACRO_HOME_SLUG,
  });

  console.log(`\n✓ Banco Macro settings applied. siteName="${SITE_NAME}"\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
