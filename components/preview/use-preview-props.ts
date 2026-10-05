/**
 * Preview Props Hook (manual inspector-mode tagging)
 *
 * REMOVE WHEN SOURCE MAPS RETURN
 *
 * Inspector mode = click an element in the Contentful preview iframe and jump
 * to the matching field in the editor. Normally Content Source Maps tag
 * elements automatically, but they are turned off in this project (they break
 * personalization — see `lib/contentful/client.ts`). Until Contentful supports
 * both together, every field that should be click-to-edit is tagged by hand:
 *
 * ```tsx
 * const { getProps } = usePreviewProps({ sys });
 * <h1 {...getProps("heading")}>{heading}</h1>
 * ```
 *
 * Rules for new components: tag every element that renders a text, rich text,
 * or media field. See `docs/contentful/content-preview.md#inspector-mode`.
 *
 * Removal checklist (when source maps are supported again):
 * 1. Set `includeContentSourceMaps: true` in `lib/contentful/client.ts`.
 * 2. `grep -rn "REMOVE WHEN SOURCE MAPS RETURN"` and delete every tag + this file.
 * 3. Delete the "Inspector mode tagging" rules in `AGENTS.md` and the docs.
 */

"use client";

import { ContentfulLivePreview } from "@contentful/live-preview";

import { useDraftMode } from "./live-preview-provider";

// =============================================================================
// Types
// =============================================================================

/** Minimal entry shape: only `sys` is read. Any Contentful entry satisfies it. */
type TaggableEntry = {
  sys: {
    id: string;
    space?: { sys?: { id?: string } };
    environment?: { sys?: { id?: string } };
  };
};

/** `data-contentful-*` attributes to spread onto an element, or `{}` when inactive. */
type PreviewProps = ReturnType<typeof ContentfulLivePreview.getProps> | Record<string, never>;

// =============================================================================
// Hook
// =============================================================================

/**
 * Returns a `getProps(fieldId)` function that produces inspector-mode
 * attributes for one entry.
 *
 * - Returns `{}` outside draft mode so production HTML never contains entry,
 *   space, or environment IDs. (The SDK alone would emit them until its
 *   provider initializes.)
 * - Passes `space` and `environment` from `entry.sys` so edits route to the
 *   correct space if content from another space is mixed in later.
 * - Always safe to spread: never returns `null`.
 */
export function usePreviewProps(entry?: TaggableEntry | null) {
  const isDraftMode = useDraftMode();

  const getProps = (fieldId: string): PreviewProps => {
    if (!isDraftMode || !entry?.sys?.id) return {};

    return (
      ContentfulLivePreview.getProps({
        entryId: entry.sys.id,
        fieldId,
        space: entry.sys.space?.sys?.id,
        environment: entry.sys.environment?.sys?.id,
      }) ?? {}
    );
  };

  return { getProps };
}
