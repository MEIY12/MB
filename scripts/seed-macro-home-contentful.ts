/**
 * Wires Banco Macro home sections into Contentful for live preview.
 * Run: bun run scripts/seed-macro-home-contentful.ts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  doc,
  patchEntry,
  ref,
  refs,
  removeEntry,
  upsertEntry,
} from "../.claude/skills/xerox-page/lib/cma";
import { MACRO_HOME_SLUG } from "../lib/macro-home/content";
import {
  MACRO_COLLECTION_ACCESOS,
  MACRO_COLLECTION_BENEFITS,
  MACRO_COLLECTION_EMPRESA,
  MACRO_COLLECTION_EMPRESA_SEGMENTS,
  MACRO_COLLECTION_OFFERS,
  MACRO_COLLECTION_SEGMENT,
  MACRO_COLLECTION_VCARDS,
  MACRO_CTA_CULTURA_MODULE,
  MACRO_CTA_SECURITY_BANNER,
  MACRO_FF_CULTURA_HEADING,
  MACRO_FF_SECURITY_HEADING,
  MACRO_PAGE_ENTRY_ID,
  MACRO_PAGE_INTERNAL_NAME,
} from "../lib/macro-home/contentful-constants";

type JsonContent = typeof import("../lib/macro-home/macro-home-content.json");
type AssetMap = {
  mapping: Record<string, { mediaWrapperId: string }>;
};

const root = join(import.meta.dir, "..");
const content = JSON.parse(
  readFileSync(join(root, "lib/macro-home/macro-home-content.json"), "utf8")
) as JsonContent;
const assets = JSON.parse(
  readFileSync(join(root, ".xerox/www.macro.com.ar/home-page/assets.json"), "utf8")
) as AssetMap;

function mw(url: string): ReturnType<typeof ref> | undefined {
  const id = assets.mapping[url]?.mediaWrapperId;
  return id ? ref(id) : undefined;
}

async function link(id: string, label: string, href: string) {
  await upsertEntry(id, "link", {
    internalName: id,
    label,
    urlTarget: href,
  });
  return id;
}

async function cta(
  id: string,
  name: string,
  heading: string,
  body: string,
  href: string,
  imageUrl?: string,
  theme = "Default"
) {
  const linkId = `${id}-link`;
  await link(linkId, heading, href);
  await upsertEntry(id, "callToAction", {
    internalName: name,
    heading,
    body: doc(body),
    theme,
    ...(imageUrl && mw(imageUrl) ? { media: mw(imageUrl) } : {}),
    link: refs([linkId]),
  });
}

async function banner(
  id: string,
  name: string,
  heading: string,
  body: string,
  href: string,
  imageUrl: string,
  theme: string
) {
  const linkId = `${id}-link`;
  await link(linkId, "Conocer más", href);
  await upsertEntry(id, "banner", {
    internalName: name,
    heading,
    body: doc(body),
    theme,
    media: mw(imageUrl),
    mediaPosition: "Background",
    contentPosition: "middle-right",
    size: "Medium",
    link: refs([linkId]),
  });
}

async function main() {
  await upsertEntry(MACRO_PAGE_ENTRY_ID, "uniquePage", {
    internalName: MACRO_PAGE_INTERNAL_NAME,
    title: "Banco Macro",
    slug: MACRO_HOME_SLUG,
  });

  for (let i = 0; i < content.slides.length; i++) {
    const s = content.slides[i];
    const theme =
      s.boxBg.includes("57, 227)") || s.boxBg.includes("#0039")
        ? "Emphasized"
        : s.boxBg.includes("255, 255")
          ? "Default"
          : "Subtle";
    await banner(
      `xh-macro-hero-${i + 1}`,
      `Macro Hero – ${s.title.slice(0, 40)}`,
      s.title.replace(/<[^>]+>/g, "").slice(0, 80),
      s.paragraphs[0] ?? "",
      s.ctas[0]?.href ?? s.cta.href,
      s.desktop,
      theme
    );
  }

  for (let i = 0; i < content.cards.length; i++) {
    const c = content.cards[i];
    await cta(
      `xh-macro-offer-${i + 1}`,
      `Macro Offer – ${c.title}`,
      c.title,
      c.body,
      c.cta.href,
      c.image
    );
  }

  for (let i = 0; i < content.bannerDuo.length; i++) {
    const b = content.bannerDuo[i];
    await cta(
      `xh-macro-segment-${i + 1}`,
      `Macro Segment – ${b.title}`,
      b.title,
      b.body,
      b.cta.href,
      b.bg,
      "Default"
    );
  }

  for (let i = 0; i < content.accesos.length; i++) {
    const a = content.accesos[i];
    await cta(
      `xh-macro-acceso-${i + 1}`,
      `Macro Acceso – ${a.label}`,
      a.label,
      a.label,
      a.href,
      a.icon
    );
  }

  const benefitItems = content.bm.slice(0, 5);
  for (let i = 0; i < benefitItems.length; i++) {
    const b = benefitItems[i];
    await cta(
      `xh-macro-benefit-${i + 1}`,
      `Macro Benefit – ${b.title}`,
      b.title,
      b.body,
      b.cta.href,
      b.image
    );
  }

  await upsertEntry("xh-macro-col-offers", "collection", {
    internalName: MACRO_COLLECTION_OFFERS,
    heading: "Productos",
    layout: "Grid",
    items: refs(content.cards.map((_, i) => `xh-macro-offer-${i + 1}`)),
  });

  await upsertEntry("xh-macro-col-segment", "collection", {
    internalName: MACRO_COLLECTION_SEGMENT,
    heading: "Segmentos",
    layout: "Grid",
    items: refs(content.bannerDuo.map((_, i) => `xh-macro-segment-${i + 1}`)),
  });

  await upsertEntry("xh-macro-col-accesos", "collection", {
    internalName: MACRO_COLLECTION_ACCESOS,
    heading: content.h2s[0]?.text ?? "Todo lo que Macro tiene para vos",
    layout: "Carousel (Multi)",
    items: refs(content.accesos.map((_, i) => `xh-macro-acceso-${i + 1}`)),
  });

  await upsertEntry("xh-macro-col-benefits", "collection", {
    internalName: MACRO_COLLECTION_BENEFITS,
    heading: content.h2s[1]?.text ?? "Beneficios pensados para vos",
    layout: "Carousel (Multi)",
    items: refs(benefitItems.map((_, i) => `xh-macro-benefit-${i + 1}`)),
  });

  await cta(
    "xh-macro-empresa-module",
    MACRO_COLLECTION_EMPRESA + " – module",
    "Queremos acompañar a tu negocio",
    content.modules[0].lines.find((l) => l.tag === "P" && l.text)?.text ?? "",
    "https://www.macro.com.ar/empresas",
    content.modules[0].image,
    "Emphasized"
  );

  await cta(
    "xh-macro-wide-security",
    MACRO_CTA_SECURITY_BANNER,
    content.banner2[1].title,
    content.banner2[1].body,
    content.banner2[1].cta.href,
    content.banner2[1].image,
    "Subtle"
  );

  await cta(
    "xh-macro-cultura-module",
    MACRO_CTA_CULTURA_MODULE,
    "DIORAMA* de Gaspar Libedinsky",
    content.modules[1].lines.find((l) => l.tag === "P" && l.text)?.text ?? "",
    "https://www.macro.com.ar/",
    content.modules[1].image
  );

  const vcardItems = content.vcards.filter((v) => v.title && !v.image.endsWith("macro.com.ar/"));
  for (let i = 0; i < vcardItems.length; i++) {
    const v = vcardItems[i];
    await cta(
      `xh-macro-vcard-${i + 1}`,
      `Macro Vcard – ${v.title}`,
      v.title,
      v.body,
      v.cta.href,
      v.image,
      "Emphasized"
    );
  }

  await upsertEntry("xh-macro-ff-security", "flexFragment", {
    internalName: MACRO_FF_SECURITY_HEADING,
    heading: content.h2s[3]?.text ?? "Operá siempre con seguridad",
    body: doc(" "),
  });

  await upsertEntry("xh-macro-ff-cultura", "flexFragment", {
    internalName: MACRO_FF_CULTURA_HEADING,
    heading: content.h2s[4]?.text ?? "Acercate a disfrutar del arte y la cultura",
    body: doc(" "),
  });

  await upsertEntry("xh-macro-col-empresa", "collection", {
    internalName: MACRO_COLLECTION_EMPRESA,
    heading: content.h2s[2]?.text ?? "Potenciamos tu empresa con las mejores herramientas",
    layout: "Stack",
    items: refs([
      "xh-macro-empresa-module",
      "xh-macro-offer-1",
      "xh-macro-offer-2",
      "xh-macro-offer-3",
      "xh-macro-offer-4",
    ]),
  });

  await upsertEntry("xh-macro-col-empresa-segments", "collection", {
    internalName: MACRO_COLLECTION_EMPRESA_SEGMENTS,
    heading: "Empresa segments",
    layout: "Grid",
    items: refs(["xh-macro-segment-3", "xh-macro-segment-4"]),
  });

  await upsertEntry("xh-macro-col-vcards", "collection", {
    internalName: MACRO_COLLECTION_VCARDS,
    heading: "Herramientas",
    layout: "Carousel (Multi)",
    items: refs(vcardItems.map((_, i) => `xh-macro-vcard-${i + 1}`)),
  });

  await removeEntry("xh-macro-wide-negocio");
  await removeEntry("xh-macro-home-page");

  await patchEntry(MACRO_PAGE_ENTRY_ID, {
    hero: refs(content.slides.map((_, i) => `xh-macro-hero-${i + 1}`)),
    content: refs([
      "xh-macro-col-offers",
      "xh-macro-col-segment",
      "xh-macro-col-accesos",
      "xh-macro-col-benefits",
      "xh-macro-col-empresa",
      "xh-macro-col-empresa-segments",
      "xh-macro-ff-security",
      "xh-macro-wide-security",
      "xh-macro-ff-cultura",
      "xh-macro-cultura-module",
      "xh-macro-col-vcards",
    ]),
  });

  console.log("\n✓ Macro home Contentful entries seeded for live preview.\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
