/**
 * Collection Component
 *
 * Renders a `collection` entry: heading, intro, and CMS-authored items arranged
 * in one of nine layouts.
 *
 * Theme (Default / Subtle / Emphasized) applies to every layout, including
 * Accordion and Tabs. When theme is "Emphasized", the accent color of the first
 * CallToAction item's editorial thumbnail becomes the background.
 */
import type { Entry } from "contentful";

import { usePreviewProps } from "@/components/preview";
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
import { sectionVariants } from "@/components/ui/section-theme";
import { getBackgroundTheme } from "@/lib/color";
import { extractMediaAccentColor, getContentType, isContentfulEntry } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCollectionSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type CollectionProps = WithClassName<TypedEntry<TypeCollectionSkeleton>>;

/**
 * CMS `layout` field values on `collection`. Written out (not derived from the
 * generated type) because generated fields are wrapped in `EntryFieldTypes.Symbol<…>`.
 * Must match the Contentful dropdown exactly.
 */
type CollectionCmsLayout =
  | "Accordion"
  | "Alternating Stack"
  | "Analogous"
  | "Carousel (Full)"
  | "Carousel (Multi)"
  | "Default"
  | "Grid"
  | "Stack"
  | "Tabs";

type ResolvedCollectionLayout = {
  layout: CollectionLayoutType;
  variant?: LayoutVariant;
  /** When set, skips auto-resolution in LayoutResolver */
  itemLayoutType?: LayoutType;
  /** Alternate editorial-card `layout` Left/Right per item (Alternating Stack) */
  alternateDuplex?: boolean;
};

// =============================================================================
// Variants
// =============================================================================

/**
 * Extra classes for the Accordion / Tabs layout roots so their shared UI
 * primitives stay readable on the Emphasized (primary) background. The
 * primitives hardcode foreground/muted colors, so we override by data-slot
 * here instead of editing `components/ui/`.
 */
const emphasizedInteractiveClasses = cn(
  "[&_[data-slot=accordion-item]]:border-primary-foreground/30",
  "[&_[data-slot=accordion-trigger]_svg]:text-primary-foreground",
  "[&_[data-slot=tabs-list]]:bg-primary-foreground/10",
  "[&_[data-slot=tabs-trigger]:not([data-state=active])]:text-primary-foreground/70"
);

// =============================================================================
// Helpers
// =============================================================================

/**
 * Extracts accent color from the first CTA item's editorial thumbnail.
 * Returns undefined if there is no CTA or it has no accent color.
 */
function extractCtaAccentColor(items: unknown[] | undefined): string | undefined {
  const firstCta = items?.find(
    (item) => isContentfulEntry(item) && getContentType(item as Entry) === "callToAction"
  );
  if (!firstCta) return undefined;

  const fields = (firstCta as { fields: { editorialThumbnail?: unknown } }).fields;
  return extractMediaAccentColor(fields.editorialThumbnail);
}

/**
 * Maps `collection` CMS layout values to LayoutResolver props.
 *
 * | CMS layout          | Arrangement           | Item layoutType                    |
 * |---------------------|-----------------------|------------------------------------|
 * | Default             | Grid (optimal)        | auto: 1→hero, >1→card              |
 * | Analogous           | Grid (optimal)        | generic                            |
 * | Grid                | Grid (default cols)   | auto: card                         |
 * | Carousel (Full)     | Carousel (single)     | hero                               |
 * | Carousel (Multi)    | Carousel (multi)      | editorial                          |
 * | Stack               | Grid (block / 1-col)  | editorial                          |
 * | Alternating Stack   | Grid (block / 1-col)  | editorial (+ alternating Left/Right)|
 * | Accordion           | Accordion             | accordion (auto)                   |
 * | Tabs                | Tabs                  | panel (auto)                       |
 */
function resolveCollectionLayout(
  layout: CollectionCmsLayout | undefined
): ResolvedCollectionLayout {
  switch (layout ?? "Default") {
    case "Analogous":
      return { layout: "Default", variant: "optimal", itemLayoutType: "generic" };
    case "Grid":
      return { layout: "Grid" };
    case "Carousel (Full)":
      return { layout: "Carousel", variant: "single", itemLayoutType: "hero" };
    case "Carousel (Multi)":
      return { layout: "Carousel", variant: "multi", itemLayoutType: "editorial" };
    case "Stack":
      return { layout: "Default", variant: "block", itemLayoutType: "editorial" };
    case "Alternating Stack":
      return {
        layout: "Default",
        variant: "block",
        itemLayoutType: "editorial",
        alternateDuplex: true,
      };
    case "Accordion":
      return { layout: "Accordion" };
    case "Tabs":
      return { layout: "Tabs" };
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
 * Renders a Collection with heading, introduction, and content items.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={collectionEntry} />
 * ```
 */
export function Collection({ sys, fields, className }: CollectionProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { heading, introduction, items, theme = "Default", layout, viewMoreLink } = fields;

  const {
    layout: resolvedLayout,
    variant,
    itemLayoutType,
    alternateDuplex,
  } = resolveCollectionLayout(layout);

  // Accent color from CTA items only applies to the Emphasized theme
  const isEmphasized = theme === "Emphasized";
  const accentColorHex = isEmphasized ? extractCtaAccentColor(items) : undefined;
  const themeClass = getBackgroundTheme(accentColorHex);

  return (
    <div
      className={cn(
        "group/collection",
        sectionVariants({ theme }),
        themeClass && "group",
        themeClass,
        className
      )}
      data-theme={theme}
      data-component="collection"
      data-variant="generic"
      style={accentColorHex ? { backgroundColor: accentColorHex } : undefined}
    >
      <CollectionHeader
        heading={heading}
        headingProps={getProps("heading")}
        introductionProps={getProps("introduction")}
        introduction={introduction}
        viewMoreLink={viewMoreLink}
        theme={isEmphasized ? "Bold" : "Default"}
      />

      <LayoutResolver
        layout={resolvedLayout}
        items={(items ?? []) as CollectionItem[]}
        itemLayoutType={itemLayoutType}
        variant={variant}
        isCurated
        className={isEmphasized ? emphasizedInteractiveClasses : undefined}
        getItemExtraProps={
          alternateDuplex ? (index) => ({ layout: index % 2 === 0 ? "Left" : "Right" }) : undefined
        }
      />
    </div>
  );
}
