/**
 * Merge Tag
 *
 * Inline personalization: resolves an `nt_mergetag` Contentful entry against
 * the current visitor profile (via its `nt_mergetag_id` dot-notation path,
 * e.g. `traits.firstName`, `location.city`) and renders the matching value,
 * falling back to the entry's `nt_fallback` field when unresolved. Used by
 * `components/rich-text/rich-text.tsx` for CMS-authored `nt_mergetag`
 * embedded entries (narrowed there via `isMergeTagEntry`).
 */

"use client";

import { useMergeTagResolver } from "@contentful/optimization-react-web";
import type { MergeTagEntry } from "@contentful/optimization-react-web/api-schemas";

// =============================================================================
// Types
// =============================================================================

type MergeTagProps = {
  /** A resolved `nt_mergetag` entry (e.g. `node.data.target` from rich text, narrowed via `isMergeTagEntry`). */
  entry: MergeTagEntry;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a visitor-specific profile value for an `nt_mergetag` entry,
 * falling back to the entry's `nt_fallback` field when unresolved. Must
 * render under `OptimizationProvider` — check `useIsP13nEnabled()` before
 * rendering this component (see `rich-text.tsx` for the pattern).
 *
 * @example
 * ```tsx
 * <MergeTag entry={node.data.target} />
 * ```
 */
export function MergeTag({ entry }: MergeTagProps) {
  const { getMergeTagValue } = useMergeTagResolver();

  // The SDK's own resolver already falls back to `entry.fields.nt_fallback`
  // whenever it can't resolve a profile value, so no `??` fallback is needed here.
  return <>{getMergeTagValue(entry)}</>;
}
