/**
 * Component Resolver
 *
 * The heart of the content rendering system. Takes any Contentful entry
 * and automatically resolves and renders the correct React component.
 */

"use client";

import { useContentfulLiveUpdates } from "@contentful/live-preview/react";

import { Debug } from "@/components/debug";
import { ComponentErrorFallback, ErrorBoundary } from "@/components/error-boundary";
import { OptimizedEntryWrapper } from "@/components/optimization";
import { useDraftMode } from "@/components/preview";
import { useRenderMode } from "@/lib/render-mode";

import { type LayoutType, resolveComponent } from "./component-registry";
import { type ComponentResolverInput, type ContentfulEntry, isContentfulEntry } from "./types";

// =============================================================================
// Types
// =============================================================================

interface ComponentResolverProps {
  /** The Contentful entry data to render */
  data: ComponentResolverInput;
  /** The layout context for rendering (defaults to "generic") */
  layoutType?: LayoutType;
  /** Additional props to pass to the resolved component */
  extraProps?: Record<string, unknown>;
}

// =============================================================================
// Component
// =============================================================================

/**
 * Resolves and renders any Contentful entry using the correct component.
 *
 * How it works:
 * 1. Validates that the entry has data (is published, not errored)
 * 2. Looks up which component to use from the component registry
 * 3. Falls back to Debug component if no matching component found
 *
 * @example
 * ```tsx
 * // Render a unique page
 * <ComponentResolver data={uniquePageEntry} layoutType="page" />
 *
 * // Render in generic (uniform) card layout for a list
 * <ComponentResolver data={blogPostEntry} />
 * ```
 */
export function ComponentResolver({
  data,
  layoutType = "generic",
  extraProps,
}: ComponentResolverProps) {
  // Get live data from Contentful (must be called unconditionally)
  const liveData = useContentfulLiveUpdates(data) as ContentfulEntry;
  const isDraftMode = useDraftMode();
  const renderMode = useRenderMode();

  // Extract content type (null if unresolved entry)
  const contentType = isContentfulEntry(data) ? data.sys.contentType.sys.id : null;

  // Look up the component from the registry.
  const Component = contentType ? resolveComponent(contentType, layoutType, renderMode) : null;

  // Skip unresolved links (deleted/unpublished referenced entries)
  if (!contentType) {
    return null;
  }

  if (!Component) {
    // Only log warning in draft mode to keep production logs clean
    if (isDraftMode) {
      console.warn(`No component registered for "${contentType}" with layout "${layoutType}"`);
    }
    return <Debug {...liveData} />;
  }

  return (
    <ErrorBoundary fallback={<ComponentErrorFallback />}>
      <OptimizedEntryWrapper data={liveData} as={layoutType === "inline-block" ? "span" : "div"}>
        {(resolvedEntry) => <Component {...resolvedEntry} {...extraProps} />}
      </OptimizedEntryWrapper>
    </ErrorBoundary>
  );
}
