/**
 * Curated Collection Component
 *
 * Renders a curatedCollection entry with a heading, intro, and CMS-authored items
 * arranged in one of five layouts (Default / Analogous / Carousel / Stack / Alternating Stack).
 *
 * When theme is "Emphasized", extracts accent color from the first CallToAction
 * item's editorial thumbnail and applies it as a background with appropriate
 * dark/light theming. Child elements can use `group-[.dark]:` selectors to adapt.
 */
import { cva } from "class-variance-authority";

import {
  type CollectionItem,
  type CollectionLayoutType,
  LayoutResolver,
  type LayoutType,
  type LayoutVariant,
  type TypedEntry,
  type WithClassName,
} from "@/components/rendering";
import { CollectionHeader } from "@/components/ui/collection-header";
import { getBackgroundTheme } from "@/lib/color";
import {
  extractClickThroughButtons,
  extractMediaAccentColor,
  getContentType,
  isContentfulEntry,
} from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCuratedCollectionSkeleton } from "@/types/contentful";

// =============================================================================
// Variants
// =============================================================================

export const sectionVariants = cva("", {
  variants: {
    theme: {
      Default: "",
      Emphasized:
        "relative bg-primary text-primary-foreground before:absolute before:inset-0 before:left-1/2 before:w-screen before:-translate-x-1/2 before:bg-inherit before:-z-10 py-24",
      Subtle: "bg-muted/40",
    },
  },
  defaultVariants: {
    theme: "Default",
  },
});

// =============================================================================
// Helpers
// =============================================================================

/**
 * Extracts accent color from the first CTA item's editorial thumbnail.
 * Only considers the first CTA in the collection, ignoring any others.
 * Returns undefined if no CTA items or the first CTA has no accent color.
 */
function extractCtaAccentColor(items: unknown[] | undefined): string | undefined {
  if (!items) return undefined;

  const firstCta = items.find(
    (item) => isContentfulEntry(item) && getContentType(item) === "callToAction"
  );

  if (!firstCta) return undefined;

  const fields = (firstCta as { fields: { editorialThumbnail?: unknown } }).fields;
  return extractMediaAccentColor(fields.editorialThumbnail);
}

// =============================================================================
// Types
// =============================================================================

/** CMS `layout` field values on curatedCollection */
type CuratedCollectionLayout = "Alternating Stack" | "Analogous" | "Carousel" | "Default" | "Stack";

type ResolvedCuratedLayout = {
  layout: CollectionLayoutType;
  variant?: LayoutVariant;
  /** When set, skips auto-resolution (Analogous / Stack / Carousel overrides) */
  itemLayoutType?: LayoutType;
  /** Alternate editorial-card `layout` Left/Right per item (Alternating Stack) */
  alternateDuplex?: boolean;
};

type CuratedCollectionProps = WithClassName<TypedEntry<TypeCuratedCollectionSkeleton>>;

// =============================================================================
// Layout Resolution
// =============================================================================

/**
 * Maps curatedCollection CMS layout values to LayoutResolver props.
 *
 * | CMS layout          | Arrangement              | Item layoutType                       |
 * |---------------------|--------------------------|----------------------------------------|
 * | Default             | Grid (optimal)           | auto: 1→hero, >1→card (isCurated)     |
 * | Analogous           | Grid (optimal)           | generic                                |
 * | Carousel            | Carousel (multi)         | editorial                              |
 * | Stack               | Grid (block / 1-col)     | editorial                              |
 * | Alternating Stack   | Grid (block / 1-col)     | editorial (+ alternating Left/Right)  |
 */
function resolveCuratedLayout(layout: CuratedCollectionLayout | undefined): ResolvedCuratedLayout {
  switch (layout ?? "Default") {
    case "Analogous":
      return { layout: "Default", variant: "optimal", itemLayoutType: "generic" };
    case "Carousel":
      return { layout: "Carousel", itemLayoutType: "editorial" };
    case "Stack":
      return { layout: "Default", variant: "block", itemLayoutType: "editorial" };
    case "Alternating Stack":
      return {
        layout: "Default",
        variant: "block",
        itemLayoutType: "editorial",
        alternateDuplex: true,
      };
    case "Default":
    default:
      // itemLayoutType left unset — LayoutResolver + isCurated resolves 1→hero / >1→card
      return { layout: "Default", variant: "optimal" };
  }
}

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Curated Collection with heading, introduction, and content items.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={curatedCollectionEntry} />
 * ```
 */
export function CuratedCollection({ fields, className }: CuratedCollectionProps) {
  const { heading, introduction, items, theme, layout, viewMoreLink } = fields;

  const {
    layout: resolvedLayout,
    variant,
    itemLayoutType,
    alternateDuplex,
  } = resolveCuratedLayout(layout);

  const viewMoreButtons = extractClickThroughButtons(viewMoreLink, "View All");

  // Extract accent color from CTA items for background theming (only for Emphasized theme)
  const isEmphasizedTheme = theme === "Emphasized";
  const accentColorHex = isEmphasizedTheme ? extractCtaAccentColor(items) : undefined;
  const themeClass = getBackgroundTheme(accentColorHex);

  return (
    <div
      className={cn(
        "group/curated",
        sectionVariants({ theme }),
        themeClass && "group",
        themeClass,
        className
      )}
      data-theme={theme}
      data-component="curated-collection"
      data-variant="generic"
      style={accentColorHex ? { backgroundColor: accentColorHex } : undefined}
    >
      <CollectionHeader
        heading={heading}
        introduction={introduction}
        viewMoreLink={viewMoreLink}
        theme={theme === "Emphasized" ? "Bold" : "Default"}
      />

      <LayoutResolver
        layout={resolvedLayout}
        items={(items ?? []) as CollectionItem[]}
        itemLayoutType={itemLayoutType}
        variant={variant}
        isCurated
        getItemExtraProps={
          alternateDuplex ? (index) => ({ layout: index % 2 === 0 ? "Left" : "Right" }) : undefined
        }
      />
      {viewMoreButtons.length > 0 && (
        <div className="mt-6 flex justify-center gap-2">
          {viewMoreButtons.map((btn) => (
            <a key={btn.id} href={btn.href} className="text-primary underline">
              {btn.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
