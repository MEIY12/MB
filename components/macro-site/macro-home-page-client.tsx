"use client";

import type { Entry } from "contentful";
import { useMemo } from "react";

import { macroHomeContent } from "@/lib/macro-home/content";
import {
  type MacroHomeAccesoView,
  type MacroHomeBannerDuoView,
  type MacroHomeBenefitView,
  type MacroHomeCardView,
  type MacroHomeContentSection,
  type MacroHomeModuleView,
  type MacroHomeVcardView,
  type MacroHomeWideBannerView,
  mapMacroHomePage,
  refreshCollectionSection,
  refreshStandaloneSection,
  resolveCollectionOnPage,
  resolveEntryOnPage,
} from "@/lib/macro-home/contentful-map";

import { MacroAccesosCarousel } from "./macro-accesos-carousel";
import { MacroCtaAnchor } from "./macro-cta-anchor";
import { MacroHeroCarousel } from "./macro-hero-carousel";
import { MacroHorizontalScroll } from "./macro-horizontal-scroll";
import { MacroPreviewProvider } from "./macro-preview-context";
import { useMacroInspect } from "./macro-use-inspect";
import { useMacroLivePage } from "./use-macro-live-page";

type Props = {
  pageEntry: Entry | null;
};

type MacroPageProps = { page: Entry | null };

function MacroOfferCard({
  card,
  page,
  onNavy,
}: { card: MacroHomeCardView; onNavy?: boolean } & MacroPageProps) {
  const { getProps } = useMacroInspect(card.preview);
  return (
    <article className={`macro-offer-card${onNavy ? "macro-offer-card--on-navy" : ""}`}>
      <div className="macro-offer-card__copy">
        <h3 {...getProps("heading")}>{card.title}</h3>
        <p className="macro-offer-card__lede" {...getProps("body")}>
          {card.body}
        </p>
        <MacroCtaAnchor
          parentPreview={card.preview}
          cta={card.cta}
          className={`macro-offer-card__btn${onNavy ? "macro-offer-card__btn--navy" : ""}`}
        />
      </div>
      <div className="macro-offer-card__media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...getProps("media")} src={card.image} alt="" width={228} height={240} />
      </div>
    </article>
  );
}

function MacroSegmentBanner({ banner, page }: { banner: MacroHomeBannerDuoView } & MacroPageProps) {
  const { getProps } = useMacroInspect(banner.preview);
  return (
    <article
      className="macro-segment-banner"
      style={{ backgroundImage: `url(${banner.bg})` }}
      {...getProps("media")}
    >
      <div className="macro-segment-banner__pic" aria-hidden="true" />
      <div className="macro-segment-banner__copy">
        <h3 style={{ color: banner.titleColor }} {...getProps("heading")}>
          {banner.title}
        </h3>
        <p style={{ color: banner.bodyColor }} {...getProps("body")}>
          {banner.body}
        </p>
        <MacroCtaAnchor
          parentPreview={banner.preview}
          cta={banner.cta}
          className="macro-segment-banner__cta"
          style={{ backgroundColor: banner.cta.bg, color: banner.cta.color }}
        />
      </div>
    </article>
  );
}

function MacroBenefitCard({ benefit, page }: { benefit: MacroHomeBenefitView } & MacroPageProps) {
  const { getProps } = useMacroInspect(benefit.preview);
  return (
    <article className="macro-benefit-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...getProps("media")} src={benefit.image} alt="" width={240} height={182} />
      <div>
        <h3 {...getProps("heading")}>{benefit.title}</h3>
        <p {...getProps("body")}>{benefit.body}</p>
        <MacroCtaAnchor
          parentPreview={benefit.preview}
          cta={benefit.cta}
          className="macro-cta macro-cta--link"
        />
      </div>
    </article>
  );
}

function MacroModuleBlock({ module, page }: { module: MacroHomeModuleView } & MacroPageProps) {
  const { getProps } = useMacroInspect(module.preview);
  const isLeft = module.align === "left";
  return (
    <div className={`macro-container macro-module macro-module--${isLeft ? "left" : "right"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        {...getProps("media")}
        src={module.image}
        alt=""
        width={isLeft ? 520 : 450}
        height={isLeft ? 400 : 450}
      />
      <div className="macro-module__copy">
        {module.heading ? (
          <h3 className="macro-module__title" {...getProps("heading")}>
            {module.heading}
          </h3>
        ) : null}
        {module.body ? (
          <p className="macro-module__body" {...getProps("body")}>
            {module.body}
          </p>
        ) : null}
        {module.cta.label ? (
          <MacroCtaAnchor
            parentPreview={module.preview}
            cta={module.cta}
            className="macro-cta macro-cta--link"
          />
        ) : null}
      </div>
    </div>
  );
}

function MacroWideBanner({
  banner,
  page,
  security,
}: { banner: MacroHomeWideBannerView; security?: boolean } & MacroPageProps) {
  const { getProps } = useMacroInspect(banner.preview);
  return (
    <article
      className={`macro-wide-banner${security ? "macro-wide-banner--security" : ""}`}
      style={{
        backgroundColor: banner.bg,
        backgroundImage: `url(${banner.image})`,
      }}
      {...getProps("media")}
    >
      <h3 {...getProps("heading")}>{banner.title}</h3>
      <p {...getProps("body")}>{banner.body}</p>
      <MacroCtaAnchor
        parentPreview={banner.preview}
        cta={banner.cta}
        className="macro-cta macro-cta--primary"
      />
    </article>
  );
}

function MacroVcard({ card, page }: { card: MacroHomeVcardView } & MacroPageProps) {
  const { getProps } = useMacroInspect(card.preview);
  return (
    <article className="macro-vcard">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...getProps("media")} src={card.image} alt="" width={280} height={320} />
      <h3 {...getProps("heading")}>{card.title}</h3>
      <p {...getProps("body")}>{card.body}</p>
      {card.cta.label ? (
        <MacroCtaAnchor
          parentPreview={card.preview}
          cta={card.cta}
          className="macro-cta macro-cta--link"
        />
      ) : null}
    </article>
  );
}

function MacroOffersSection({
  section,
  page,
}: { section: Extract<MacroHomeContentSection, { kind: "offers" }> } & MacroPageProps) {
  const { getProps } = useMacroInspect(section.collectionEntry ?? section.collection);
  return (
    <section className="macro-section macro-section--cards">
      <div className="macro-container">
        <div className="macro-offer-grid" {...getProps("items")}>
          {section.cards.map((card) => (
            <MacroOfferCard
              key={card.preview?.sys.id ?? `${card.title}-${card.cta.href}`}
              card={card}
              page={page}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function MacroSegmentSection({
  section,
  page,
  onNavy,
}: {
  section: Extract<MacroHomeContentSection, { kind: "segment" }>;
  onNavy?: boolean;
} & MacroPageProps) {
  const { getProps } = useMacroInspect(section.collectionEntry ?? section.collection);
  return (
    <section className={`macro-section macro-section--duo${onNavy ? "macro-section--navy" : ""}`}>
      <div className="macro-container macro-banner-duo" {...getProps("items")}>
        {section.banners.slice(0, 2).map((b) => (
          <MacroSegmentBanner key={b.preview?.sys.id ?? b.title} banner={b} page={page} />
        ))}
      </div>
    </section>
  );
}

function MacroAccesosSection({
  section,
  page,
}: { section: Extract<MacroHomeContentSection, { kind: "accesos" }> } & MacroPageProps) {
  const { getProps } = useMacroInspect(section.collectionEntry ?? section.collection);
  return (
    <section className="macro-section macro-section--accesos">
      <div className="macro-container">
        <h2
          className="macro-h2 macro-h2--center"
          style={{ color: section.headingColor }}
          {...getProps("heading")}
        >
          {section.heading}
        </h2>
        <div {...getProps("items")}>
          <MacroAccesosCarousel
            items={section.items}
            renderTile={(item, key) => <MacroAccesoTile key={key} item={item} page={page} />}
          />
        </div>
      </div>
    </section>
  );
}

function MacroBenefitsSection({
  section,
  page,
}: { section: Extract<MacroHomeContentSection, { kind: "benefits" }> } & MacroPageProps) {
  const { getProps } = useMacroInspect(section.collectionEntry ?? section.collection);
  return (
    <section className="macro-section macro-section--benefits">
      <div className="macro-container">
        <h2 className="macro-h2" style={{ color: section.headingColor }} {...getProps("heading")}>
          {section.heading}
        </h2>
        <MacroHorizontalScroll
          className="macro-benefits-scroll"
          ariaLabel="Beneficios"
          {...getProps("items")}
        >
          {section.items.map((b) => (
            <MacroBenefitCard
              key={b.preview?.sys.id ?? `${b.title}-${b.cta.href}`}
              benefit={b}
              page={page}
            />
          ))}
        </MacroHorizontalScroll>
      </div>
    </section>
  );
}

function MacroEmpresaSection({
  section,
  page,
}: { section: Extract<MacroHomeContentSection, { kind: "empresa" }> } & MacroPageProps) {
  const { getProps } = useMacroInspect(section.collectionEntry ?? section.collection);
  return (
    <>
      <section className="macro-section macro-section--empresas-heading macro-section--navy">
        <div className="macro-container">
          <h2
            className="macro-h2 macro-h2--on-navy"
            style={{ color: section.headingColor }}
            {...getProps("heading")}
          >
            {section.heading}
          </h2>
        </div>
      </section>
      <section
        className="macro-section macro-section--module macro-section--navy"
        {...getProps("items")}
      >
        <MacroModuleBlock module={section.module} page={page} />
      </section>
      <section className="macro-section macro-section--navy">
        <div className="macro-container">
          <div className="macro-offer-grid macro-offer-grid--4" {...getProps("items")}>
            {section.cards.map((card) => (
              <MacroOfferCard
                key={card.preview?.sys.id ?? `navy-${card.title}`}
                card={card}
                page={page}
                onNavy
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function MacroHeadingSection({
  section,
  page,
}: { section: Extract<MacroHomeContentSection, { kind: "heading" }> } & MacroPageProps) {
  const { getProps } = useMacroInspect(section.preview);
  return (
    <section className="macro-section">
      <div className="macro-container">
        <h2 className="macro-h2" style={{ color: section.color }} {...getProps("heading")}>
          {section.text}
        </h2>
      </div>
    </section>
  );
}

function MacroWideBannerSection({
  section,
  page,
}: {
  section: Extract<MacroHomeContentSection, { kind: "wide-banner" }>;
} & MacroPageProps) {
  const security = section.banner.title.toLowerCase().includes("seguridad");
  return (
    <section className="macro-section macro-section--wide-banner">
      <div className="macro-container">
        <MacroWideBanner banner={section.banner} page={page} security={security} />
      </div>
    </section>
  );
}

function MacroModuleSection({
  section,
  page,
}: { section: Extract<MacroHomeContentSection, { kind: "module" }> } & MacroPageProps) {
  return (
    <section className="macro-section macro-section--module">
      <MacroModuleBlock module={section.module} page={page} />
    </section>
  );
}

function MacroVcardsSection({
  section,
  page,
}: { section: Extract<MacroHomeContentSection, { kind: "vcards" }> } & MacroPageProps) {
  const { getProps } = useMacroInspect(section.collectionEntry ?? section.collection);
  return (
    <section className="macro-section macro-section--vcards macro-section--navy">
      <div className="macro-container">
        <MacroHorizontalScroll
          className="macro-vcards-scroll"
          ariaLabel="Herramientas empresas"
          {...getProps("items")}
        >
          {section.items.map((card) => (
            <MacroVcard key={card.preview?.sys.id ?? card.title} card={card} page={page} />
          ))}
        </MacroHorizontalScroll>
      </div>
    </section>
  );
}

function MacroAccesoTile({ item, page }: { item: MacroHomeAccesoView } & MacroPageProps) {
  const { getProps } = useMacroInspect(item.preview);
  return (
    <a href={item.href} className="macro-acceso-tile" {...getProps("link")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...getProps("media")} src={item.icon} alt="" width={48} height={48} />
      <span {...getProps("heading")}>{item.label}</span>
    </a>
  );
}

function MacroContentSection({
  section,
  page,
  revisionFingerprint,
}: {
  section: MacroHomeContentSection;
  page: Entry | null;
  revisionFingerprint: string;
}) {
  const collectionId = "collection" in section ? section.collection?.sys.id : undefined;
  const standaloneId =
    section.kind === "wide-banner" || section.kind === "module" || section.kind === "heading"
      ? (section.entry?.sys.id ?? section.preview?.sys.id)
      : undefined;

  const collectionEntry = useMemo(() => {
    if (!collectionId || !page) {
      return "collectionEntry" in section ? section.collectionEntry : null;
    }
    return (
      resolveCollectionOnPage(page, collectionId) ??
      ("collectionEntry" in section ? section.collectionEntry : null)
    );
  }, [collectionId, section, revisionFingerprint]);

  const standaloneEntry = useMemo(() => {
    if (!standaloneId || !page) {
      return section.kind === "wide-banner" ||
        section.kind === "module" ||
        section.kind === "heading"
        ? section.entry
        : null;
    }
    if (section.kind === "wide-banner" || section.kind === "module" || section.kind === "heading") {
      return resolveEntryOnPage(page, standaloneId) ?? section.entry;
    }
    return null;
  }, [standaloneId, section, revisionFingerprint]);

  const resolvedSection = useMemo(() => {
    if (collectionEntry && "collectionEntry" in section) {
      const next = refreshCollectionSection(section, collectionEntry, page, macroHomeContent);
      if ("collection" in next && collectionEntry) {
        return { ...next, collection: { sys: collectionEntry.sys }, collectionEntry };
      }
      return next;
    }
    if (
      standaloneEntry &&
      (section.kind === "wide-banner" || section.kind === "module" || section.kind === "heading")
    ) {
      return refreshStandaloneSection(section, standaloneEntry, macroHomeContent);
    }
    return section;
  }, [collectionEntry, standaloneEntry, section, revisionFingerprint]);

  switch (resolvedSection.kind) {
    case "offers":
      return <MacroOffersSection section={resolvedSection} page={page} />;
    case "segment":
      return (
        <MacroSegmentSection
          section={resolvedSection}
          page={page}
          onNavy={resolvedSection.onNavy}
        />
      );
    case "accesos":
      return <MacroAccesosSection section={resolvedSection} page={page} />;
    case "benefits":
      return <MacroBenefitsSection section={resolvedSection} page={page} />;
    case "empresa":
      return <MacroEmpresaSection section={resolvedSection} page={page} />;
    case "heading":
      return <MacroHeadingSection section={resolvedSection} page={page} />;
    case "wide-banner":
      return <MacroWideBannerSection section={resolvedSection} page={page} />;
    case "module":
      return <MacroModuleSection section={resolvedSection} page={page} />;
    case "vcards":
      return <MacroVcardsSection section={resolvedSection} page={page} />;
    default:
      return null;
  }
}

function sectionReactKey(section: MacroHomeContentSection): string {
  if ("collection" in section && section.collection?.sys.id) return section.collection.sys.id;
  if (section.kind === "wide-banner" || section.kind === "module" || section.kind === "heading") {
    return section.preview?.sys.id ?? section.entry?.sys.id ?? section.kind;
  }
  return section.kind;
}

export function MacroHomePageClient({ pageEntry }: Props) {
  const { page, layoutFingerprint, revisionFingerprint } = useMacroLivePage(pageEntry);

  return (
    <MacroPreviewProvider page={page} revisionFingerprint={revisionFingerprint}>
      <MacroHomePageView
        page={page}
        layoutFingerprint={layoutFingerprint}
        revisionFingerprint={revisionFingerprint}
      />
    </MacroPreviewProvider>
  );
}

function MacroHomePageView({
  page,
  layoutFingerprint,
  revisionFingerprint,
}: {
  page: Entry | null;
  layoutFingerprint: string;
  revisionFingerprint: string;
}) {
  const vm = useMemo(
    () => mapMacroHomePage(page, macroHomeContent),
    [layoutFingerprint, revisionFingerprint, page]
  );

  const pagePreviewEntry = page?.sys?.id ? { sys: { id: page.sys.id } } : vm.page;
  const { getProps: pagePreview } = useMacroInspect(pagePreviewEntry);
  const pageFields =
    page?.fields && typeof page.fields === "object"
      ? (page.fields as { title?: string; internalName?: string })
      : null;
  const pageTitle = pageFields?.title ?? "Banco Macro";

  return (
    <div className="macro-home mc-main-content mc-operaciones mc-beneficios" lang="es">
      <h1 className="sr-only" {...pagePreview("title")}>
        {pageTitle}
      </h1>
      {pageFields?.internalName ? (
        <p className="sr-only" {...pagePreview("internalName")}>
          {pageFields.internalName}
        </p>
      ) : null}
      <div {...pagePreview("hero")}>
        <MacroHeroCarousel slides={vm.slides} page={page} />
      </div>

      <div className="macro-home__content-sections" {...pagePreview("content")}>
        {vm.contentSections.map((section) => (
          <MacroContentSection
            key={sectionReactKey(section)}
            section={section}
            page={page}
            revisionFingerprint={revisionFingerprint}
          />
        ))}
      </div>
    </div>
  );
}
