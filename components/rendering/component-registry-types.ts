/**
 * Component Registry Types
 *
 * Shared types for the render-config system: layout-type unions, per-content-type
 * layout maps, and the `ContentTypeRenderConfig` shape each config file exports.
 *
 * =============================================================================
 * TABLE OF CONTENTS
 * =============================================================================
 *
 * 1. LAYOUT TYPE UNIONS
 *    - PageLayoutType              Slug-page ladder: page/generic/card/hero/editorial
 *    - SpecialtyLayoutType         Composition helpers: compact/avatar/accordion/…
 *    - LayoutType                  Union of both
 *
 * 2. REGISTRY COMPONENT TYPES
 *    - RegisteredComponentProps    Props the resolver passes at runtime
 *    - RegistryComponent           Erased component type used by the registry
 *    - LayoutMapping               Partial layoutType → component map
 *    - ComponentRegistry           contentTypeId → LayoutMapping
 *
 * 3. PER-CONTENT-TYPE CONFIG TYPES
 *    - EntryLayoutComponent<T>     Typed component for one skeleton
 *    - ContentTypeLayouts<T>       layoutType → component
 *    - ContentTypeRenderConfig<T>  The object each config file exports
 *
 * =============================================================================
 */
import type { EntrySkeletonType } from "contentful";
import type { ComponentType } from "react";

import type { ContentTypeId } from "./content-type-ids";
import type { ContentfulEntry, TypedEntry } from "./types";

/**
 * Page-entry ladder — slug content types should aim for these five.
 * Filename suffix matches layoutType (except `page` → bare `{name}.tsx`).
 *
 * | layoutType  | File                         | Composition                            |
 * |-------------|------------------------------|------------------------------------------|
 * | page        | `{name}.tsx`                 | Header band + body (own-page chrome)   |
 * | generic     | `*-generic-card.tsx`         | Uniform card tile                      |
 * | card        | `*-card.tsx`                 | Type-specific card, no description     |
 * | hero        | `*-hero.tsx`                 | Two-column promo band (embedded)       |
 * | editorial   | `*-editorial-card.tsx`       | 50/50 promo card                       |
 *
 * `page` = this entry’s own route header. `hero` = embedded in another page’s
 * CMS hero field or Stack. `editorial` = 50/50 promo card (carousels always use this).
 */
export type PageLayoutType = "page" | "generic" | "card" | "hero" | "editorial";

/**
 * Specialty layouts — composition / collection helpers, not the page ladder.
 *
 * | layoutType       | Role                                      | Typical files            |
 * |------------------|-------------------------------------------|--------------------------|
 * | compact          | Dense byline (name + role)                | `*-compact.tsx`          |
 * | avatar           | Tiny image for bylines / overlays         | `*-avatar.tsx`           |
 * | accordion        | Row inside Accordion collections          | `*-accordion.tsx`        |
 * | panel            | Pane inside Tabs collections              | `*-panel.tsx`            |
 * | menu             | Nav / menu item rendering                 | —                        |
 * | embedded-block   | Block embed inside rich text              | `*-embedded-block.tsx`   |
 * | inline-block     | Inline embed inside rich text             | disclaimer marker, etc.  |
 */
export type SpecialtyLayoutType =
  "compact" | "avatar" | "accordion" | "panel" | "menu" | "embedded-block" | "inline-block";

/**
 * All layout types the component registry can resolve.
 */
export type LayoutType = PageLayoutType | SpecialtyLayoutType;

/** Props the resolver passes at runtime (generic Contentful entry). */
export type RegisteredComponentProps = ContentfulEntry;

/**
 * Resolved registry component: typed components are registered per skeleton,
 * but the resolver only knows a generic entry at compile time.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RegistryComponent = ComponentType<any>;

export type LayoutMapping = Partial<Record<LayoutType, RegistryComponent>>;

export type ComponentRegistry = Record<string, LayoutMapping>;

/** React component for one Contentful entry shape. */
export type EntryLayoutComponent<T extends EntrySkeletonType> = ComponentType<TypedEntry<T>>;

export type ContentTypeLayouts<T extends EntrySkeletonType> = Partial<
  Record<LayoutType, EntryLayoutComponent<T>>
>;

/**
 * One Contentful content type and its layout → component mapping.
 * Annotate each file with `: ContentTypeRenderConfig<Type…Skeleton>` so layout wiring is checked.
 */
export type ContentTypeRenderConfig<T extends EntrySkeletonType> = {
  readonly typename: ContentTypeId;
  readonly layouts: ContentTypeLayouts<T>;
  /**
   * Optional overrides used only on the mobile route (`useRenderMode() === "mobile"`).
   * Same shape as `layouts`. Any layout not listed here falls back to the web
   * component, so add only the variants that should look different on mobile.
   */
  readonly mobile?: ContentTypeLayouts<T>;
};
