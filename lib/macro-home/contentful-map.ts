import { documentToPlainTextString } from "@contentful/rich-text-plain-text-renderer";
import type { Entry } from "contentful";

import {
  extractClickThroughButtons,
  extractMediaWrapperImageUrl,
  findEntriesByContentType,
  getContentType,
  isContentfulEntry,
} from "@/lib/contentful/utils";

import type { MacroHomeContent } from "./content";
import { macroHomeContent as fallbackContent } from "./content";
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
} from "./contentful-constants";

function fieldsOf<T>(entry: Entry): T {
  return entry.fields as T;
}

/** Minimal shape for `usePreviewProps` — keep full `sys` from the CPA entry when possible. */
export type MacroPreviewEntry = {
  sys: Entry["sys"];
};

/** Button copy lives on linked `link` entries (`label`); parent CTA/banner owns the `link` reference field. */
export type MacroHomeInspectableCta = {
  label: string;
  href: string;
  bg?: string;
  color?: string;
  cls?: string;
  border?: string;
  linkPreview?: MacroPreviewEntry;
};

export type MacroHomeSlideView = Omit<MacroHomeContent["slides"][number], "cta" | "ctas"> & {
  preview?: MacroPreviewEntry;
  ctas: MacroHomeInspectableCta[];
  cta: MacroHomeInspectableCta;
};

export type MacroHomeCardView = Omit<MacroHomeContent["cards"][number], "cta"> & {
  preview?: MacroPreviewEntry;
  cta: MacroHomeInspectableCta;
};

export type MacroHomeBannerDuoView = Omit<MacroHomeContent["bannerDuo"][number], "cta"> & {
  preview?: MacroPreviewEntry;
  cta: MacroHomeInspectableCta;
};

export type MacroHomeAccesoView = MacroHomeContent["accesos"][number] & {
  preview?: MacroPreviewEntry;
  cta: MacroHomeInspectableCta;
};

export type MacroHomeBenefitView = Omit<MacroHomeContent["bm"][number], "cta"> & {
  preview?: MacroPreviewEntry;
  cta: MacroHomeInspectableCta;
};

export type MacroHomeOffersSection = {
  kind: "offers";
  collection: MacroPreviewEntry | null;
  collectionEntry: Entry | null;
  cards: MacroHomeCardView[];
};

export type MacroHomeSegmentSection = {
  kind: "segment";
  collection: MacroPreviewEntry | null;
  collectionEntry: Entry | null;
  banners: MacroHomeBannerDuoView[];
  onNavy?: boolean;
};

export type MacroHomeAccesosSection = {
  kind: "accesos";
  collection: MacroPreviewEntry | null;
  collectionEntry: Entry | null;
  heading: string;
  headingColor: string;
  items: MacroHomeAccesoView[];
};

export type MacroHomeBenefitsSection = {
  kind: "benefits";
  collection: MacroPreviewEntry | null;
  collectionEntry: Entry | null;
  heading: string;
  headingColor: string;
  items: MacroHomeBenefitView[];
};

export type MacroHomeModuleView = {
  image: string;
  heading: string;
  body: string;
  cta: MacroHomeInspectableCta;
  align: "left" | "right";
  preview?: MacroPreviewEntry;
};

export type MacroHomeWideBannerView = Omit<MacroHomeContent["banner2"][number], "cta"> & {
  preview?: MacroPreviewEntry;
  cta: MacroHomeInspectableCta;
};

export type MacroHomeVcardView = Omit<MacroHomeContent["vcards"][number], "cta"> & {
  preview?: MacroPreviewEntry;
  cta: MacroHomeInspectableCta;
};

export type MacroHomeHeadingSection = {
  kind: "heading";
  preview: MacroPreviewEntry | null;
  entry: Entry | null;
  text: string;
  color: string;
  onNavy?: boolean;
};

export type MacroHomeEmpresaSection = {
  kind: "empresa";
  collection: MacroPreviewEntry | null;
  collectionEntry: Entry | null;
  heading: string;
  headingColor: string;
  module: MacroHomeModuleView;
  cards: MacroHomeCardView[];
};

export type MacroHomeWideBannerSection = {
  kind: "wide-banner";
  preview: MacroPreviewEntry | null;
  entry: Entry | null;
  banner: MacroHomeWideBannerView;
};

export type MacroHomeModuleSection = {
  kind: "module";
  preview: MacroPreviewEntry | null;
  entry: Entry | null;
  module: MacroHomeModuleView;
};

export type MacroHomeVcardsSection = {
  kind: "vcards";
  collection: MacroPreviewEntry | null;
  collectionEntry: Entry | null;
  items: MacroHomeVcardView[];
};

export type MacroHomeContentSection =
  | MacroHomeOffersSection
  | MacroHomeSegmentSection
  | MacroHomeAccesosSection
  | MacroHomeBenefitsSection
  | MacroHomeEmpresaSection
  | MacroHomeWideBannerSection
  | MacroHomeHeadingSection
  | MacroHomeModuleSection
  | MacroHomeVcardsSection;

export type MacroHomeViewModel = {
  page: MacroPreviewEntry | null;
  collections: {
    accesos: MacroPreviewEntry | null;
    benefits: MacroPreviewEntry | null;
  };
  /** Renders in Contentful `content` field order (live preview reorder). */
  contentSections: MacroHomeContentSection[];
  slides: MacroHomeSlideView[];
  cards: MacroHomeCardView[];
  bannerDuo: MacroHomeBannerDuoView[];
  accesos: MacroHomeAccesoView[];
  benefits: MacroHomeBenefitView[];
  h2s: MacroHomeContent["h2s"];
};

/** Entry id from a resolved entry or an unresolved CPA / live-preview link. */
function entryLinkId(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const sys = (value as { sys?: { id?: string } }).sys;
  return sys?.id ?? null;
}

function referenceIds(page: Entry, field: "content" | "hero"): string[] {
  const list = fieldsOf<{ content?: unknown[]; hero?: unknown[] }>(page)[field] ?? [];
  return list.map(entryLinkId).filter((id): id is string => Boolean(id));
}

function indexCollections(page: Entry): Map<string, Entry> {
  return new Map(findEntriesByContentType(page, "collection").map((c) => [c.sys.id, c]));
}

function indexBanners(page: Entry): Map<string, Entry> {
  return new Map(findEntriesByContentType(page, "banner").map((b) => [b.sys.id, b]));
}

function indexCallToActions(page: Entry): Map<string, Entry> {
  return new Map(findEntriesByContentType(page, "callToAction").map((c) => [c.sys.id, c]));
}

function indexFlexFragments(page: Entry): Map<string, Entry> {
  return new Map(findEntriesByContentType(page, "flexFragment").map((f) => [f.sys.id, f]));
}

function indexLinks(page: Entry): Map<string, Entry> {
  return new Map(findEntriesByContentType(page, "link").map((l) => [l.sys.id, l]));
}

/** CPA often returns `link` as stubs; resolve labels from the page tree for inspector + copy. */
function hydrateLinkReferences(entry: Entry, page: Entry | null): Entry {
  if (!page) return entry;
  const type = getContentType(entry);
  if (type !== "callToAction" && type !== "banner") return entry;
  const fields = fieldsOf<{ link?: unknown[] }>(entry);
  const linkField = fields.link;
  if (!linkField?.length) return entry;
  const linksById = indexLinks(page);
  let changed = false;
  const nextLinks = linkField.map((item) => {
    if (isContentfulEntry(item)) return item;
    const id = entryLinkId(item);
    if (id && linksById.has(id)) {
      changed = true;
      return linksById.get(id)!;
    }
    return item;
  });
  if (!changed) return entry;
  return {
    ...entry,
    fields: {
      ...(entry.fields as Record<string, unknown>),
      link: nextLinks,
    },
  } as Entry;
}

/** Changes when page `content` / `hero` or collection item order changes — use in React deps. */
export function macroHomeLayoutFingerprint(page: Entry | null | undefined): string {
  if (!page) return "";
  const collections = findEntriesByContentType(page, "collection");
  const itemPart = collections
    .map(
      (c) =>
        `${c.sys.id}[${collectionItems(c)
          .map((i) => i.sys.id)
          .join("|")}]`
    )
    .join(";");
  const contentPart = referenceIds(page, "content").join(",");
  const heroPart = referenceIds(page, "hero").join(",");
  return `${heroPart}::${contentPart}::${itemPart}`;
}

const MACRO_HOME_REVISION_TYPES = [
  "uniquePage",
  "collection",
  "banner",
  "callToAction",
  "link",
  "flexFragment",
  "mediaWrapper",
] as const;

/** Changes when any nested entry field updates — use for live preview without layout remaps. */
export function macroHomeRevisionFingerprint(page: Entry | null | undefined): string {
  if (!page) return "";
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const contentType of MACRO_HOME_REVISION_TYPES) {
    for (const entry of findEntriesByContentType(page, contentType)) {
      const id = entry.sys.id;
      if (seen.has(id)) continue;
      seen.add(id);
      const rev = entry.sys.revision ?? entry.sys.updatedAt;
      parts.push(`${id}:${rev}`);
    }
  }
  return parts.sort().join("|");
}

/** Resolved collection for live preview (keeps working when `content` is link stubs). */
export function resolveCollectionOnPage(page: Entry | null | undefined, id: string): Entry | null {
  if (!page) return null;
  return indexCollections(page).get(id) ?? null;
}

function asPreview(entry: Entry | undefined | null): MacroPreviewEntry | null {
  if (!entry?.sys?.id) return null;
  return { sys: entry.sys };
}

function previewField(entry: Entry | undefined | null): MacroPreviewEntry | undefined {
  return asPreview(entry) ?? undefined;
}

function firstResolvedLinkEntry(linkField: unknown[] | undefined): Entry | null {
  for (const item of linkField ?? []) {
    if (!isContentfulEntry(item)) continue;
    const entry = item as Entry;
    if (getContentType(entry) === "link") return entry;
  }
  for (const item of linkField ?? []) {
    if (isContentfulEntry(item)) return item as Entry;
  }
  return null;
}

function mapInspectableCta(
  linkField: unknown[] | undefined,
  fallback: MacroHomeInspectableCta
): MacroHomeInspectableCta {
  const buttons = extractClickThroughButtons(linkField);
  const button = buttons[0];
  return {
    ...fallback,
    label: button?.label ?? fallback.label,
    href: button?.href ?? fallback.href,
    linkPreview: previewField(firstResolvedLinkEntry(linkField)),
  };
}

function collectionPreview(col: Entry): MacroPreviewEntry | null {
  return asPreview(col);
}

function plainBody(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  try {
    return documentToPlainTextString(
      body as Parameters<typeof documentToPlainTextString>[0]
    ).trim();
  } catch {
    return "";
  }
}

function themeBoxBg(theme?: string): string {
  switch (theme) {
    case "Emphasized":
      return "rgb(0, 57, 227)";
    case "Subtle":
      return "rgb(255, 255, 255)";
    default:
      return "rgba(0, 0, 0, 0)";
  }
}

function buildContentSections(
  page: Entry,
  staticFallback: MacroHomeContent
): MacroHomeContentSection[] {
  const collectionsById = indexCollections(page);
  const ctasById = indexCallToActions(page);
  const flexById = indexFlexFragments(page);
  const sections: MacroHomeContentSection[] = [];
  let offerIdx = 0;
  let segmentIdx = 0;
  let accesoIdx = 0;
  let benefitIdx = 0;

  for (const refId of referenceIds(page, "content")) {
    const col = collectionsById.get(refId);
    if (!col) {
      const cta = ctasById.get(refId);
      if (cta) {
        const ctaSection = sectionFromStandaloneCta(
          hydrateLinkReferences(cta, page),
          staticFallback
        );
        if (ctaSection) sections.push(ctaSection);
      } else {
        const ff = flexById.get(refId);
        if (ff) {
          const headingSection = sectionFromFlexFragment(ff, staticFallback);
          if (headingSection) sections.push(headingSection);
        }
      }
      continue;
    }
    const colFields = fieldsOf<{ internalName?: string; heading?: string }>(col);
    const items = resolvedCollectionItems(col, page);

    switch (colFields.internalName) {
      case MACRO_COLLECTION_OFFERS:
        sections.push({
          kind: "offers",
          collection: asPreview(col),
          collectionEntry: col,
          cards:
            items.length > 0
              ? items.map((e) => mapCtaToOfferCard(e, offerIdx++))
              : staticFallback.cards,
        });
        break;
      case MACRO_COLLECTION_SEGMENT:
        sections.push({
          kind: "segment",
          collection: asPreview(col),
          collectionEntry: col,
          banners:
            items.length > 0
              ? items.map((e) => mapCtaToSegmentBanner(e, segmentIdx++))
              : staticFallback.bannerDuo,
        });
        break;
      case MACRO_COLLECTION_ACCESOS:
        sections.push({
          kind: "accesos",
          collection: asPreview(col),
          collectionEntry: col,
          heading: colFields.heading ?? staticFallback.h2s[0]?.text ?? "",
          headingColor: staticFallback.h2s[0]?.color ?? "",
          items:
            items.length > 0
              ? items.map((e) => mapCtaToAcceso(e, accesoIdx++))
              : staticFallback.accesos.map((a, i) => accesoFromStatic(a, i)),
        });
        break;
      case MACRO_COLLECTION_BENEFITS:
        sections.push({
          kind: "benefits",
          collection: asPreview(col),
          collectionEntry: col,
          heading: colFields.heading ?? staticFallback.h2s[1]?.text ?? "",
          headingColor: staticFallback.h2s[1]?.color ?? "",
          items:
            items.length > 0
              ? items.map((e) => mapCtaToBenefit(e, benefitIdx++))
              : staticFallback.bm.slice(0, 5),
        });
        break;
      case MACRO_COLLECTION_EMPRESA:
        sections.push(mapEmpresaCollection(col, items, staticFallback));
        break;
      case MACRO_COLLECTION_EMPRESA_SEGMENTS:
        sections.push({
          kind: "segment",
          collection: asPreview(col),
          collectionEntry: col,
          onNavy: true,
          banners:
            items.length > 0
              ? items.map((e, i) => mapCtaToSegmentBanner(e, i + 2))
              : staticFallback.bannerDuo.slice(2, 4),
        });
        break;
      case MACRO_COLLECTION_VCARDS:
        sections.push({
          kind: "vcards",
          collection: asPreview(col),
          collectionEntry: col,
          items:
            items.length > 0
              ? items.map((e, i) => mapCtaToVcard(e, i))
              : staticFallback.vcards.filter((v) => v.title && !v.image.endsWith("macro.com.ar/")),
        });
        break;
      default:
        break;
    }
  }

  return sections;
}

function sectionFromStandaloneCta(
  cta: Entry,
  staticFallback: MacroHomeContent
): MacroHomeWideBannerSection | MacroHomeModuleSection | null {
  const name = fieldsOf<{ internalName?: string }>(cta).internalName;
  if (name === MACRO_CTA_SECURITY_BANNER) {
    return {
      kind: "wide-banner",
      preview: asPreview(cta),
      entry: cta,
      banner: mapCtaToWideBanner(cta, 1, staticFallback),
    };
  }
  if (name === MACRO_CTA_CULTURA_MODULE) {
    return {
      kind: "module",
      preview: asPreview(cta),
      entry: cta,
      module: mapCtaToModule(cta, 1, staticFallback),
    };
  }
  return null;
}

function sectionFromFlexFragment(
  ff: Entry,
  staticFallback: MacroHomeContent
): MacroHomeHeadingSection | null {
  const name = fieldsOf<{ internalName?: string }>(ff).internalName;
  const fallback =
    name === MACRO_FF_SECURITY_HEADING
      ? staticFallback.h2s[3]
      : name === MACRO_FF_CULTURA_HEADING
        ? staticFallback.h2s[4]
        : null;
  if (!fallback) return null;
  const fields = fieldsOf<{ heading?: string }>(ff);
  return {
    kind: "heading",
    preview: asPreview(ff),
    entry: ff,
    text: fields.heading ?? fallback.text,
    color: fallback.color,
    onNavy: false,
  };
}

function mapEmpresaCollection(
  col: Entry,
  items: Entry[],
  staticFallback: MacroHomeContent
): MacroHomeEmpresaSection {
  const colFields = fieldsOf<{ heading?: string }>(col);
  const moduleEntry = items[0];
  const cardEntries = items.slice(1);
  return {
    kind: "empresa",
    collection: asPreview(col),
    collectionEntry: col,
    heading: colFields.heading ?? staticFallback.h2s[2]?.text ?? "",
    headingColor: staticFallback.h2s[2]?.color ?? "",
    module:
      moduleEntry != null
        ? mapCtaToModule(moduleEntry, 0, staticFallback)
        : mapCtaToModuleFromFallback(staticFallback.modules[0], "left"),
    cards:
      cardEntries.length > 0
        ? cardEntries.map((e, i) => mapCtaToOfferCard(e, i))
        : staticFallback.cards,
  };
}

function defaultContentSections(staticFallback: MacroHomeContent): MacroHomeContentSection[] {
  return [
    ...defaultUpperContentSections(staticFallback),
    ...defaultLowerContentSections(staticFallback),
  ];
}

function defaultUpperContentSections(staticFallback: MacroHomeContent): MacroHomeContentSection[] {
  return [
    { kind: "offers", collection: null, collectionEntry: null, cards: staticFallback.cards },
    {
      kind: "segment",
      collection: null,
      collectionEntry: null,
      banners: staticFallback.bannerDuo,
    },
    {
      kind: "accesos",
      collection: null,
      collectionEntry: null,
      heading: staticFallback.h2s[0]?.text ?? "",
      headingColor: staticFallback.h2s[0]?.color ?? "",
      items: staticFallback.accesos.map((a, i) => accesoFromStatic(a, i)),
    },
    {
      kind: "benefits",
      collection: null,
      collectionEntry: null,
      heading: staticFallback.h2s[1]?.text ?? "",
      headingColor: staticFallback.h2s[1]?.color ?? "",
      items: staticFallback.bm.slice(0, 5),
    },
  ];
}

function defaultLowerContentSections(staticFallback: MacroHomeContent): MacroHomeContentSection[] {
  return [
    {
      kind: "empresa",
      collection: null,
      collectionEntry: null,
      heading: staticFallback.h2s[2]?.text ?? "",
      headingColor: staticFallback.h2s[2]?.color ?? "",
      module: mapCtaToModuleFromFallback(staticFallback.modules[0], "left"),
      cards: staticFallback.cards,
    },
    {
      kind: "segment",
      collection: null,
      collectionEntry: null,
      onNavy: true,
      banners: staticFallback.bannerDuo.slice(2, 4),
    },
    {
      kind: "wide-banner",
      preview: null,
      entry: null,
      banner: { ...staticFallback.banner2[1], preview: undefined },
    },
    {
      kind: "heading",
      preview: null,
      entry: null,
      text: staticFallback.h2s[4]?.text ?? "",
      color: staticFallback.h2s[4]?.color ?? "",
    },
    {
      kind: "module",
      preview: null,
      entry: null,
      module: mapCtaToModuleFromFallback(staticFallback.modules[1], "right"),
    },
    {
      kind: "vcards",
      collection: null,
      collectionEntry: null,
      items: staticFallback.vcards.filter((v) => v.title && !v.image.endsWith("macro.com.ar/")),
    },
  ];
}

/** Applies latest collection `items` order (and headings) for live preview. */
export function refreshCollectionSection(
  section: MacroHomeContentSection,
  col: Entry,
  page: Entry | null,
  staticFallback: MacroHomeContent = fallbackContent
): MacroHomeContentSection {
  const items = resolvedCollectionItems(col, page);
  const colFields = fieldsOf<{ heading?: string }>(col);

  switch (section.kind) {
    case "offers":
      return {
        ...section,
        collection: collectionPreview(col),
        collectionEntry: col,
        cards: items.length > 0 ? items.map((e, i) => mapCtaToOfferCard(e, i)) : section.cards,
      };
    case "segment":
      return {
        ...section,
        collection: collectionPreview(col),
        collectionEntry: col,
        banners:
          items.length > 0 ? items.map((e, i) => mapCtaToSegmentBanner(e, i)) : section.banners,
      };
    case "accesos":
      return {
        ...section,
        collection: collectionPreview(col),
        collectionEntry: col,
        heading: colFields.heading ?? section.heading,
        items: items.length > 0 ? items.map((e, i) => mapCtaToAcceso(e, i)) : section.items,
      };
    case "benefits":
      return {
        ...section,
        collection: collectionPreview(col),
        collectionEntry: col,
        heading: colFields.heading ?? section.heading,
        items: items.length > 0 ? items.map((e, i) => mapCtaToBenefit(e, i)) : section.items,
      };
    case "empresa":
      return mapEmpresaCollection(col, items, staticFallback);
    case "vcards":
      return {
        ...section,
        collection: collectionPreview(col),
        collectionEntry: col,
        items: items.length > 0 ? items.map((e, i) => mapCtaToVcard(e, i)) : section.items,
      };
    default:
      return section;
  }
}

/** Latest resolved entry from the page CPA payload (hero banners, CTAs, collections, etc.). */
export function resolveEntryOnPage(page: Entry | null | undefined, id: string): Entry | null {
  if (!page) return null;
  const banner = indexBanners(page).get(id);
  if (banner) return hydrateLinkReferences(banner, page);
  const cta = indexCallToActions(page).get(id);
  if (cta) return hydrateLinkReferences(cta, page);
  return (
    indexCollections(page).get(id) ??
    indexFlexFragments(page).get(id) ??
    indexLinks(page).get(id) ??
    null
  );
}

function slideWithBannerEntryId(
  staticSlide: MacroHomeSlideView,
  entryId: string
): MacroHomeSlideView {
  return {
    ...staticSlide,
    preview: { sys: { id: entryId } as Entry["sys"] },
  };
}

function buildHeroSlides(page: Entry, staticFallback: MacroHomeContent): MacroHomeSlideView[] {
  const heroIds = referenceIds(page, "hero");
  if (heroIds.length === 0) return staticFallback.slides;

  const bannersById = indexBanners(page);
  return heroIds.map((id, i) => {
    const fallback = staticFallback.slides[i] ?? staticFallback.slides[0];
    const banner = bannersById.get(id);
    if (banner) {
      return mapBannerToSlide(hydrateLinkReferences(banner, page), i);
    }
    return slideWithBannerEntryId(fallback, id);
  });
}

/** Re-map a hero slide from a live `banner` entry (live preview + inspector). */
export function mapMacroHeroSlide(
  banner: Entry,
  index: number,
  page: Entry | null
): MacroHomeSlideView {
  return mapBannerToSlide(hydrateLinkReferences(banner, page), index);
}

export function refreshStandaloneSection(
  section: MacroHomeContentSection,
  entry: Entry,
  staticFallback: MacroHomeContent = fallbackContent
): MacroHomeContentSection {
  switch (section.kind) {
    case "wide-banner": {
      const idx = section.banner.title === staticFallback.banner2[0]?.title ? 0 : 1;
      return {
        ...section,
        preview: asPreview(entry),
        entry,
        banner: mapCtaToWideBanner(entry, idx, staticFallback),
      };
    }
    case "module":
      return {
        ...section,
        preview: asPreview(entry),
        entry,
        module: mapCtaToModule(entry, 1, staticFallback),
      };
    case "heading":
      return {
        ...section,
        preview: asPreview(entry),
        entry,
        text: fieldsOf<{ heading?: string }>(entry).heading ?? section.text,
      };
    default:
      return section;
  }
}

function findCollection(page: Entry, internalName: string): Entry | null {
  for (const col of indexCollections(page).values()) {
    const cFields = fieldsOf<{ internalName?: string }>(col);
    if (cFields.internalName === internalName) return col;
  }
  return null;
}

function collectionItemReferenceIds(collection: Entry | null): string[] {
  if (!collection) return [];
  const fields = fieldsOf<{ items?: unknown[] }>(collection);
  return (fields.items ?? []).map(entryLinkId).filter((id): id is string => Boolean(id));
}

function collectionItems(collection: Entry | null): Entry[] {
  if (!collection) return [];
  const fields = fieldsOf<{ items?: unknown[] }>(collection);
  return (fields.items ?? []).filter(isContentfulEntry) as Entry[];
}

/** Keeps `items` order from link ids; resolves full entries from the page tree (live preview). */
function resolvedCollectionItems(collection: Entry | null, page: Entry | null): Entry[] {
  if (!collection) return [];
  const fromLinks = collectionItemReferenceIds(collection);
  if (fromLinks.length > 0 && page) {
    const ctas = indexCallToActions(page);
    const resolved = fromLinks
      .map((id) => ctas.get(id))
      .filter((e): e is Entry => Boolean(e))
      .map((e) => hydrateLinkReferences(e, page));
    if (resolved.length > 0) return resolved;
  }
  return collectionItems(collection);
}

function mapBannerToSlide(banner: Entry, index: number): MacroHomeSlideView {
  const fields = fieldsOf<{
    heading?: string;
    body?: unknown;
    theme?: string;
    media?: unknown;
    link?: unknown[];
  }>(banner);
  const fallback = fallbackContent.slides[index] ?? fallbackContent.slides[0];
  const image = extractMediaWrapperImageUrl(fields.media) ?? fallback.desktop;
  const buttons = extractClickThroughButtons(fields.link);
  const heading = fields.heading ?? fallback.title;
  const ctaFallback: MacroHomeInspectableCta = {
    label: buttons[0]?.label ?? fallback.cta.label,
    href: buttons[0]?.href ?? fallback.cta.href,
    cls: fallback.cta?.cls ?? "",
    bg: fallback.cta?.bg ?? "rgb(0, 57, 227)",
    color: fallback.cta?.color ?? "#fff",
    border: fallback.cta?.border ?? "1px solid transparent",
  };
  const inspectableCta = mapInspectableCta(fields.link, ctaFallback);

  const boxBg = themeBoxBg(fields.theme) || fallback.boxBg;
  const onEmphasizedPanel =
    fields.theme === "Emphasized" || boxBg.includes("57, 227)") || boxBg.includes("#0039");
  const titleHtml =
    heading === fallback.title
      ? fallback.titleHtml
      : onEmphasizedPanel
        ? `<strong style="color:#FFFFFF;font-size:32px;font-weight:700;">${heading}</strong>`
        : `<strong style="color:#203AE9;font-size:32px;">${heading}</strong>`;

  return {
    preview: previewField(banner),
    boxBg,
    boxClass: fallback.boxClass,
    boxStyle: fallback.boxStyle,
    titleHtml,
    title: heading,
    paragraphs: [plainBody(fields.body) || fallback.paragraphs[0] || ""].filter(Boolean),
    paragraphColor: fallback.paragraphColor,
    ctas: [inspectableCta],
    cta: inspectableCta,
    desktop: image,
    mobile: image,
    boxRect: fallback.boxRect,
  };
}

function mapCtaToOfferCard(cta: Entry, index: number): MacroHomeCardView {
  const fields = fieldsOf<{
    heading?: string;
    body?: unknown;
    media?: unknown;
    link?: unknown[];
  }>(cta);
  const fallback = fallbackContent.cards[index] ?? fallbackContent.cards[0];
  return {
    preview: previewField(cta),
    title: fields.heading ?? fallback.title,
    body: plainBody(fields.body) || fallback.body,
    image: extractMediaWrapperImageUrl(fields.media) ?? fallback.image,
    cta: mapInspectableCta(fields.link, { ...fallback.cta }),
  };
}

function mapCtaToSegmentBanner(cta: Entry, index: number): MacroHomeBannerDuoView {
  const fields = fieldsOf<{
    heading?: string;
    body?: unknown;
    media?: unknown;
    link?: unknown[];
    theme?: string;
  }>(cta);
  const fallback = fallbackContent.bannerDuo[index] ?? fallbackContent.bannerDuo[0];

  return {
    preview: previewField(cta),
    bg: extractMediaWrapperImageUrl(fields.media) ?? fallback.bg,
    title: fields.heading ?? fallback.title,
    titleColor: fallback.titleColor,
    body: plainBody(fields.body) || fallback.body,
    bodyColor: fallback.bodyColor,
    cta: mapInspectableCta(fields.link, {
      label: fallback.cta.label,
      href: fallback.cta.href,
      bg: fallback.cta.bg,
      color: fallback.cta.color,
    }),
  };
}

function accesoFromStatic(
  item: MacroHomeContent["accesos"][number],
  index: number
): MacroHomeAccesoView {
  const fallback = fallbackContent.accesos[index] ?? item;
  return {
    ...fallback,
    cta: mapInspectableCta(undefined, {
      label: fallback.label,
      href: fallback.href,
      cls: "",
      bg: "",
      color: "",
      border: "",
    }),
  };
}

function mapCtaToAcceso(cta: Entry, index: number): MacroHomeAccesoView {
  const fields = fieldsOf<{
    heading?: string;
    media?: unknown;
    link?: unknown[];
  }>(cta);
  const fallback = fallbackContent.accesos[index] ?? fallbackContent.accesos[0];
  const buttons = extractClickThroughButtons(fields.link);

  const inspectableCta = mapInspectableCta(fields.link, {
    label: fallback.label,
    href: fallback.href,
    cls: "",
    bg: "",
    color: "",
    border: "",
  });

  return {
    preview: previewField(cta),
    label: fields.heading ?? fallback.label,
    href: inspectableCta.href,
    icon: extractMediaWrapperImageUrl(fields.media) ?? fallback.icon,
    cta: inspectableCta,
  };
}

function mapCtaToModuleFromFallback(
  mod: MacroHomeContent["modules"][number],
  align: "left" | "right"
): MacroHomeModuleView {
  return {
    align,
    image: mod.image,
    heading: "",
    body: mod.lines
      .map((l) => l.text)
      .filter(Boolean)
      .join(" "),
    cta: mapInspectableCta(undefined, { label: "", href: "" }),
  };
}

function mapCtaToModule(
  cta: Entry,
  index: number,
  staticFallback: MacroHomeContent
): MacroHomeModuleView {
  const fields = fieldsOf<{
    heading?: string;
    body?: unknown;
    media?: unknown;
    link?: unknown[];
  }>(cta);
  const fallback = staticFallback.modules[index] ?? staticFallback.modules[0];
  const linkLine = fallback.lines.find((l) => l.tag === "A");
  return {
    preview: previewField(cta),
    align: index === 0 ? "left" : "right",
    image: extractMediaWrapperImageUrl(fields.media) ?? fallback.image,
    heading: fields.heading ?? fallback.lines.find((l) => l.tag === "H3" && l.text)?.text ?? "",
    body:
      plainBody(fields.body) ||
      fallback.lines
        .filter((l) => l.tag === "P")
        .map((l) => l.text)
        .join(" "),
    cta: mapInspectableCta(fields.link, {
      label: linkLine?.text ?? "Conocer más",
      href: linkLine?.href ?? "#",
    }),
  };
}

function mapCtaToWideBanner(
  cta: Entry,
  index: number,
  staticFallback: MacroHomeContent
): MacroHomeWideBannerView {
  const fields = fieldsOf<{
    heading?: string;
    body?: unknown;
    media?: unknown;
    link?: unknown[];
    theme?: string;
  }>(cta);
  const fallback = staticFallback.banner2[index] ?? staticFallback.banner2[0];
  const bg =
    fields.theme === "Subtle"
      ? "rgb(233, 243, 255)"
      : fields.theme === "Emphasized"
        ? "rgb(0, 57, 227)"
        : fallback.bg;
  return {
    preview: previewField(cta),
    bg,
    image: extractMediaWrapperImageUrl(fields.media) ?? fallback.image,
    title: fields.heading ?? fallback.title,
    body: plainBody(fields.body) || fallback.body,
    cta: mapInspectableCta(fields.link, { ...fallback.cta }),
  };
}

function mapCtaToVcard(cta: Entry, index: number): MacroHomeVcardView {
  const fields = fieldsOf<{
    heading?: string;
    body?: unknown;
    media?: unknown;
    link?: unknown[];
  }>(cta);
  const fallback = fallbackContent.vcards[index] ?? fallbackContent.vcards[0];
  return {
    preview: previewField(cta),
    title: fields.heading ?? fallback.title,
    body: plainBody(fields.body) || fallback.body,
    image: extractMediaWrapperImageUrl(fields.media) ?? fallback.image,
    cta: mapInspectableCta(fields.link, { ...fallback.cta }),
  };
}

function mapCtaToBenefit(cta: Entry, index: number): MacroHomeBenefitView {
  const fields = fieldsOf<{
    heading?: string;
    body?: unknown;
    media?: unknown;
    link?: unknown[];
  }>(cta);
  const fallback = fallbackContent.bm[index] ?? fallbackContent.bm[0];

  return {
    preview: previewField(cta),
    title: fields.heading ?? fallback.title,
    body: plainBody(fields.body) || fallback.body,
    image: extractMediaWrapperImageUrl(fields.media) ?? fallback.image,
    cta: mapInspectableCta(fields.link, { ...fallback.cta }),
  };
}

/**
 * Builds the Macro home view from a resolved `uniquePage` entry (include depth ≥ 2).
 * Falls back to static JSON for any missing slice.
 */
export function mapMacroHomePage(
  page: Entry | null | undefined,
  staticFallback: MacroHomeContent = fallbackContent
): MacroHomeViewModel {
  if (!page) {
    return {
      page: null,
      collections: { accesos: null, benefits: null },
      contentSections: defaultContentSections(staticFallback),
      slides: staticFallback.slides,
      cards: staticFallback.cards,
      bannerDuo: staticFallback.bannerDuo,
      accesos: staticFallback.accesos.map((a, i) => accesoFromStatic(a, i)),
      benefits: staticFallback.bm.slice(0, 5),
      h2s: staticFallback.h2s,
    };
  }

  const slides = buildHeroSlides(page, staticFallback);

  const offersCol = findCollection(page, MACRO_COLLECTION_OFFERS);
  const segmentCol = findCollection(page, MACRO_COLLECTION_SEGMENT);
  const accesosCol = findCollection(page, MACRO_COLLECTION_ACCESOS);
  const benefitsCol = findCollection(page, MACRO_COLLECTION_BENEFITS);

  const offerCtas = resolvedCollectionItems(offersCol, page);
  const cards =
    offerCtas.length > 0 ? offerCtas.map((c, i) => mapCtaToOfferCard(c, i)) : staticFallback.cards;

  const segmentCtas = resolvedCollectionItems(segmentCol, page);
  const bannerDuo =
    segmentCtas.length > 0
      ? segmentCtas.map((c, i) => mapCtaToSegmentBanner(c, i))
      : staticFallback.bannerDuo;

  const accesoCtas = resolvedCollectionItems(accesosCol, page);
  const accesos =
    accesoCtas.length > 0
      ? accesoCtas.map((c, i) => mapCtaToAcceso(c, i))
      : staticFallback.accesos.map((a, i) => accesoFromStatic(a, i));

  const benefitCtas = resolvedCollectionItems(benefitsCol, page);
  const benefits =
    benefitCtas.length > 0
      ? benefitCtas.map((c, i) => mapCtaToBenefit(c, i))
      : staticFallback.bm.slice(0, 5);

  const accesosHeading = accesosCol && fieldsOf<{ heading?: string }>(accesosCol).heading;
  const benefitsHeading = benefitsCol && fieldsOf<{ heading?: string }>(benefitsCol).heading;

  const h2s = staticFallback.h2s.map((h2, i) => {
    if (i === 0 && accesosHeading) return { ...h2, text: accesosHeading };
    if (i === 1 && benefitsHeading) return { ...h2, text: benefitsHeading };
    return h2;
  });

  let contentSections = buildContentSections(page, staticFallback);
  const hasContentField = referenceIds(page, "content").length > 0;
  if (!hasContentField && contentSections.length === 0) {
    contentSections = defaultContentSections(staticFallback);
  }

  return {
    page: asPreview(page),
    collections: {
      accesos: asPreview(accesosCol),
      benefits: asPreview(benefitsCol),
    },
    contentSections,
    slides,
    cards,
    bannerDuo,
    accesos,
    benefits,
    h2s,
  };
}
