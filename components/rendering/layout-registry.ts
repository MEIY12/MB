/**
 * Layout Registry
 *
 * Maps layout type names to their React layout components.
 * This is where you register new layouts for rendering collections.
 *
 * How to add a new layout:
 * 1. Create your layout component in the "layouts/" folder
 * 2. Export it from "layouts/index.ts"
 * 3. Add an entry in layoutRegistry with the layout name as key
 *
 * @example
 * ```ts
 * import { MyLayout } from "./layouts";
 *
 * export const layoutRegistry: LayoutRegistry = {
 *   MyLayout: MyLayout,
 * };
 * ```
 *
 * =============================================================================
 * TABLE OF CONTENTS
 * =============================================================================
 *
 * 1. TYPES
 *    - CollectionItem              ComponentResolverInput with required sys.id
 *    - LayoutComponentProps        Props every layout component accepts
 *    - CollectionLayoutType        "Default" | "Carousel" | "Accordion" | "Tabs"
 *    - LayoutVariant               Variant enum (currently GridVariant only)
 *
 * 2. LAYOUT REGISTRY
 *    - layoutRegistry              CollectionLayoutType → component
 *    - layoutVariantMap            CollectionLayoutType → default variant
 *
 * 3. LOOKUP HELPERS
 *    - resolveLayout()             Layout name → component
 *    - getLayoutVariant()          Layout name → variant
 *    - isRegisteredLayout()        Type guard on layout name
 *
 * 4. ITEM LAYOUT TYPE RESOLUTION
 *    - resolveItemLayoutType()     (layout, count, isCurated) → item LayoutType
 *
 * =============================================================================
 */
import type { ComponentType } from "react";

import type { LayoutType } from "./component-registry";
// =============================================================================
// Layout Imports
// =============================================================================

import { AccordionLayout, CarouselLayout, GridLayout, TabsLayout } from "./layouts";
import type { CarouselVariant, GridVariant } from "./layouts";
import type { ComponentResolverInput } from "./types";

// =============================================================================
// Types
// =============================================================================

/** Item type with required sys.id for keying */
export type CollectionItem = ComponentResolverInput & { sys: { id: string } };

/** Base props that all layout components receive */
export type LayoutComponentProps = {
  /** Items to render in the layout */
  items: CollectionItem[];
  /** Layout type passed to ComponentResolver (affects item rendering) */
  itemLayoutType?: LayoutType;
  /** Per-item extra props passed through ComponentResolver (e.g. alternating editorial-card layout) */
  getItemExtraProps?: (index: number, item: CollectionItem) => Record<string, unknown> | undefined;
  /** Additional class names for the layout wrapper */
  className?: string;
};

/**
 * All supported layout type names.
 * These map to Contentful field values for layout selection.
 *
 * `Default` and `Grid` both resolve to the responsive `GridLayout` — `Default`
 * is what `curatedCollection` uses, `Grid` is what `basicCollection` uses.
 */
export type CollectionLayoutType =
  | "Default" // Responsive grid (curatedCollection)
  | "Grid" // Responsive grid (basicCollection)
  | "Carousel" // Single-item hero carousel
  | "Accordion" // Collapsible accordion
  | "Tabs"; // Tabbed panels

/**
 * A layout component that can render a collection of items.
 *
 * Uses `Record<string, unknown>` to allow additional props like `variant`, `loop`, etc.
 * The type safety is maintained at the individual layout component level instead.
 */
type LayoutComponent = ComponentType<LayoutComponentProps & Record<string, unknown>>;

/** The registry type: layout name -> component */
type LayoutRegistry = Record<CollectionLayoutType, LayoutComponent>;

// =============================================================================
// Layout Registry
// =============================================================================

/**
 * Maps layout names to their components.
 *
 * NOTE: These names match the Contentful field dropdown options exactly.
 * "Default" is the responsive grid — not a fallback layout.
 */
export const layoutRegistry: LayoutRegistry = {
  Default: GridLayout, // Responsive grid
  Grid: GridLayout, // Responsive grid (basicCollection alias)
  Carousel: CarouselLayout, // Single-item hero carousel
  Accordion: AccordionLayout, // Collapsible accordion
  Tabs: TabsLayout, // Tabbed panels
};

/**
 * Layout variants: grid column configs, or carousel single/multi.
 * Only an explicit `variant` prop uses the carousel values (`layoutVariantMap`
 * defaults are grid-only). Accordion/Tabs have no variants.
 */
export type LayoutVariant = GridVariant | CarouselVariant;

/**
 * Maps layout names to their default variants.
 */
export const layoutVariantMap: Partial<Record<CollectionLayoutType, LayoutVariant>> = {
  Default: "default", // Standard responsive grid (2→3 cols)
  Grid: "default", // basicCollection alias — same variant as Default
  // Carousel, Accordion, and Tabs don't use variants
};

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Resolves the layout component for a given layout type.
 * Returns undefined if not found.
 */
export function resolveLayout(layoutType: CollectionLayoutType): LayoutComponent | undefined {
  return layoutRegistry[layoutType];
}

/**
 * Gets the variant for a given layout type.
 * Returns undefined for layouts without variants (Carousel, Accordion, Tabs).
 */
export function getLayoutVariant(layoutType: CollectionLayoutType): LayoutVariant | undefined {
  return layoutVariantMap[layoutType];
}

/** Checks if a layout type is registered */
export function isRegisteredLayout(layoutType: string): layoutType is CollectionLayoutType {
  return layoutType in layoutRegistry;
}

// =============================================================================
// Item Layout Type Resolution
// =============================================================================

/** Options for resolving item layout types */
type ResolveItemLayoutOptions = {
  /**
   * Whether the collection is a CuratedCollection.
   * CuratedCollections promote a single item to hero; contentHub / other
   * Default collections always use typed cards.
   */
  isCurated?: boolean;
};

/**
 * Resolves the item layout type for a collection based on layout, item count, and context.
 *
 * This function determines which component variant (e.g., card, hero, editorial)
 * should be used to render items within a collection.
 *
 * ## Resolution Rules
 *
 * | Layout        | Standard (isCurated=false) | Curated (isCurated=true) |
 * |---------------|----------------------------|--------------------------|
 * | Default, Grid | "card"                     | 1→"hero", >1→"card"      |
 * | Carousel      | "editorial"                | "editorial"              |
 * | Accordion     | "accordion"                | "accordion"              |
 * | Tabs          | "panel"                    | "panel"                  |
 *
 * ## Design Rationale
 *
 * - **contentHub / dynamic / related lists:** Always typed cards in a grid
 * - **Curated collections:** Single item gets hero emphasis; multiples use cards
 * - **Page ladder mapping:**
 *   - `generic` → uniform card tile across types
 *   - `card` → type-specific card, no description
 *   - `hero` → two-column promo band (Stack + CMS hero field)
 *   - `editorial` → 50/50 promo card (carousels always use this)
 *   - `page` → header band + playground body
 * - **Specialty** (`compact`, `avatar`, `accordion`, `panel`, embeds): see `SpecialtyLayoutType`
 *
 * ## Override Behavior
 *
 * The explicit `itemLayoutType` prop always takes precedence over this resolution.
 *
 * @param layout - The collection layout type
 * @param itemCount - The number of items in the collection
 * @param options - Optional configuration (e.g., isCurated for CuratedCollection)
 * @returns The resolved LayoutType for rendering items
 *
 * @example
 * ```ts
 * // contentHub / standard
 * resolveItemLayoutType("Default", 1);                        // "card"
 * resolveItemLayoutType("Default", 5);                        // "card"
 *
 * // Curated collection
 * resolveItemLayoutType("Default", 1, { isCurated: true });   // "hero"
 * resolveItemLayoutType("Default", 5, { isCurated: true });   // "card"
 * resolveItemLayoutType("Carousel", 3, { isCurated: true });  // "editorial"
 * ```
 */
export function resolveItemLayoutType(
  layout: CollectionLayoutType,
  itemCount: number,
  options?: ResolveItemLayoutOptions
): LayoutType {
  const isSingleItem = itemCount === 1;
  const isCurated = options?.isCurated ?? false;

  switch (layout) {
    case "Default":
    case "Grid":
      // contentHub / standard: always typed cards
      // Curated: single → hero, multiple → typed card
      return isCurated ? (isSingleItem ? "hero" : "card") : "card";

    case "Carousel":
      // 50/50 promo cards
      return "editorial";

    case "Accordion":
      return "accordion";

    case "Tabs":
      return "panel";

    default:
      return "card";
  }
}
