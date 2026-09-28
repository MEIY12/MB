/**
 * Optimized Entry Wrapper
 *
 * Wraps a Contentful entry with the Optimization SDK's `<OptimizedEntry>` so
 * `ComponentResolver` can render it unconditionally (it needs no per-call-site
 * env check). `<OptimizedEntry>` throws if rendered without an
 * `OptimizationRoot` ancestor, so this component checks `useIsP13nEnabled()`
 * first and falls back to rendering `children(data)` directly — a no-op pass
 * through to the original entry — when the SDK isn't mounted.
 */

"use client";

import { OptimizedEntry } from "@contentful/optimization-react-web";
import type { ReactNode } from "react";

import type { ContentfulEntry } from "@/components/rendering";

import { useIsP13nEnabled } from "./optimization-provider";

// =============================================================================
// Types
// =============================================================================

type OptimizedEntryWrapperProps = {
  data: ContentfulEntry;
  children: (entry: ContentfulEntry) => ReactNode;
  /**
   * Use `"span"` when the wrapped content renders inline (e.g. an inline
   * embedded entry inside a rich text `<p>`) — `OptimizedEntry` defaults its
   * host element to `<div>`, which is invalid inside inline HTML parents and
   * causes a hydration mismatch once the browser corrects the nesting.
   */
  as?: "div" | "span";
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders `children` with the resolved entry (baseline, or a personalized
 * variant when one is selected). `OptimizedEntry`'s host element uses
 * `display: contents`, so it never affects layout.
 */
export function OptimizedEntryWrapper({ data, children, as }: OptimizedEntryWrapperProps) {
  const isP13nEnabled = useIsP13nEnabled();

  if (!isP13nEnabled) {
    return children(data);
  }

  return (
    <OptimizedEntry baselineEntry={data} as={as}>
      {(resolvedEntry) => children(resolvedEntry as ContentfulEntry)}
    </OptimizedEntry>
  );
}
