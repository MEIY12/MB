/**
 * Optimization Preview Panel
 *
 * Mounts Contentful's Optimization SDK preview panel (a Lit-based Web
 * Component) so editors can preview audiences/experiences and override
 * which variant renders, without needing the Experience API to have live
 * traffic data yet. Draft-mode only — see the gating note below.
 */

"use client";

import type { EntryCollection, EntrySkeletonType } from "contentful";
import { useEffect } from "react";

// =============================================================================
// Types
// =============================================================================

type PreviewPanelProps = {
  audiences: EntryCollection<EntrySkeletonType>;
  experiences: EntryCollection<EntrySkeletonType>;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Attaches the Optimization preview panel to the DOM. Renders nothing itself
 * — the panel is a Web Component appended directly to `document.body`.
 *
 * Only mount this when both personalization is enabled AND draft mode is
 * active (see `app/[locale]/layout.tsx`): the SDK docs call this a
 * development/staging tool, not something to ship to production visitors.
 * Draft mode is this project's existing signal for "an editor is looking at
 * this," so it's the natural gate — the same gate the rest of the preview tooling uses.
 *
 * Dynamically imported so its Lit-based dependency graph never reaches the
 * production bundle for the common case (draft mode off).
 *
 * @example
 * ```tsx
 * <PreviewPanel audiences={audiences} experiences={experiences} />
 * ```
 */
export function PreviewPanel({ audiences, experiences }: PreviewPanelProps) {
  useEffect(() => {
    let cancelled = false;

    import("@contentful/optimization-web-preview-panel")
      .then(({ default: attach }) => {
        if (!cancelled) {
          return attach({ entries: { audiences, experiences } });
        }
      })
      .catch((error: unknown) => {
        console.error("PreviewPanel: failed to attach", error);
      });

    return () => {
      cancelled = true;
    };
  }, [audiences, experiences]);

  return null;
}
