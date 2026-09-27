/**
 * Component Rendering System
 *
 * This module provides the core rendering system for Contentful content.
 * It maps Contentful content types to React components and handles
 * live preview updates via ComponentResolver.
 *
 * ## Quick Start
 *
 * ```tsx
 * import { ComponentResolver, LayoutResolver } from "@/components/rendering";
 *
 * // Render any Contentful entry
 * <ComponentResolver data={contentfulEntry} layoutType="page" />
 *
 * // Render a collection with a specific layout
 * <LayoutResolver layout="Default" items={items} itemLayoutType="editorial" />
 * ```
 *
 * ## Adding New Content Types
 *
 * See `configs/` and `component-registry.ts` for adding content types.
 *
 * ## Adding New Layouts
 *
 * See `layout-registry.ts` for instructions on adding new collection layouts.
 */

// =============================================================================
// Component Resolution
// =============================================================================

export { ComponentResolver } from "./component-resolver";
export {
  componentRegistry,
  contentTypeConfigs,
  REGISTERED_CONTENT_TYPE_IDS,
  resolveComponent,
  isRegisteredContentType,
  getAvailableLayouts,
} from "./component-registry";
export type {
  ContentTypeRenderConfig,
  RegisteredComponentProps,
  ContentTypeId,
  LayoutType,
  PageLayoutType,
  SpecialtyLayoutType,
} from "./component-registry";

// =============================================================================
// Layout Resolution
// =============================================================================

export { LayoutResolver } from "./layout-resolver";
export {
  layoutRegistry,
  layoutVariantMap,
  resolveLayout,
  getLayoutVariant,
  isRegisteredLayout,
  resolveItemLayoutType,
} from "./layout-registry";
export type {
  CollectionItem,
  CollectionLayoutType,
  LayoutComponentProps,
  LayoutVariant,
} from "./layout-registry";

// =============================================================================
// Layout Components (for direct use or extension)
// =============================================================================

export { GridLayout, AccordionLayout, TabsLayout, CarouselLayout } from "./layouts";
export { getGridClasses, type GridVariant } from "./layouts";

// =============================================================================
// Types (ContentfulEntry and isContentfulEntry are defined in lib/contentful/types.ts)
// =============================================================================

export { isContentfulEntry } from "./types";
export type {
  ComponentResolverInput,
  ContentfulEntry,
  IconData,
  TypedEntry,
  WithClassName,
} from "./types";
