/**
 * Layout Resolver
 *
 * Resolves and renders the correct layout component for a collection.
 * Works alongside ComponentResolver - while ComponentResolver handles
 * individual items, LayoutResolver handles how items are arranged.
 */
"use client";

import { ComponentErrorFallback, ErrorBoundary } from "@/components/error-boundary";

import type { LayoutType } from "./component-registry";
import {
  type CollectionItem,
  type CollectionLayoutType,
  type LayoutVariant,
  getLayoutVariant,
  resolveItemLayoutType,
  resolveLayout,
} from "./layout-registry";

// =============================================================================
// Types
// =============================================================================

type LayoutResolverProps = {
  /** The layout type determining how items are arranged */
  layout: CollectionLayoutType;
  /** Items to render in the layout */
  items: CollectionItem[];
  /** Layout type passed to ComponentResolver (affects item rendering) */
  itemLayoutType?: LayoutType;
  /** Optional variant override (e.g., "optimal" for grid). If not provided, uses the default variant for the layout type. */
  variant?: LayoutVariant;
  /**
   * Whether this is a curated collection.
   * Affects Default item layout: curated 1→editorial / >1→card; otherwise always card.
   */
  isCurated?: boolean;
  /** Per-item extra props passed through ComponentResolver (e.g. alternating editorial-card layout) */
  getItemExtraProps?: (index: number, item: CollectionItem) => Record<string, unknown> | undefined;
  /** Additional class names for the layout wrapper */
  className?: string;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Resolves and renders the correct layout for a collection of items.
 *
 * How it works:
 * 1. Looks up which layout component to use from the layout registry
 * 2. Resolves the item layout type based on layout, item count, and isCurated
 * 3. Passes the appropriate variant for grid layouts
 * 4. Falls back gracefully if no matching layout found
 *
 * Item Layout Type Resolution:
 * - If `itemLayoutType` is explicitly provided, it takes precedence (allows overrides)
 * - Otherwise, automatically resolves based on layout type, item count, and isCurated
 * - See `resolveItemLayoutType` in layout-registry.ts for the full resolution rules
 *
 * @example
 * ```tsx
 * // contentHub: always typed cards in a grid
 * <LayoutResolver layout="Default" items={entries} />
 *
 * // Curated: single item → editorial, multiple → card
 * <LayoutResolver layout="Default" items={items} isCurated />
 *
 * // Explicit override
 * <LayoutResolver layout="Default" items={items} itemLayoutType="generic" />
 * ```
 */
export function LayoutResolver({
  layout,
  items,
  itemLayoutType,
  variant: variantOverride,
  isCurated,
  getItemExtraProps,
  className,
}: LayoutResolverProps) {
  // Early return for empty items or missing layout
  if (!items || items.length === 0) return null;
  if (!layout) {
    console.warn("LayoutResolver: No layout type provided");
    return null;
  }

  // Look up the layout component from the registry
  const LayoutComponent = resolveLayout(layout);

  if (!LayoutComponent) {
    console.warn(`No layout registered for "${layout}"`);
    return null;
  }

  // Get variant for layout-specific components (e.g. grid column config)
  // Use override if provided, otherwise fall back to the mapped variant
  const variant = variantOverride ?? getLayoutVariant(layout);

  // Resolve item layout type: explicit prop takes precedence, otherwise use default
  // based on layout type, item count, and curated context
  const resolvedItemLayoutType =
    itemLayoutType ?? resolveItemLayoutType(layout, items.length, { isCurated });

  return (
    <ErrorBoundary fallback={<ComponentErrorFallback />}>
      {/* Dynamic component from registry - ESLint rule doesn't apply to registry patterns */}
      {/* eslint-disable-next-line react-hooks/static-components -- registry lookup */}
      <LayoutComponent
        items={items}
        itemLayoutType={resolvedItemLayoutType}
        getItemExtraProps={getItemExtraProps}
        className={className}
        variant={variant}
      />
    </ErrorBoundary>
  );
}
