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
 */

"use client";

import { ContentfulLivePreview } from "@contentful/live-preview";
import { useCallback } from "react";

import { useDraftMode, useLivePreviewConfig } from "./live-preview-provider";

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
type PreviewProps = Record<string, string>;

// =============================================================================
// Hook
// =============================================================================

const EMPTY_PROPS: PreviewProps = {};

/**
 * Returns a `getProps(fieldId)` function that produces inspector-mode
 * attributes for one entry.
 */
export function usePreviewProps(entry?: TaggableEntry | null) {
  const isDraftMode = useDraftMode();
  const { locale, space: defaultSpace, environment: defaultEnvironment } = useLivePreviewConfig();

  const entryId = entry?.sys?.id;
  const space = entry?.sys?.space?.sys?.id ?? defaultSpace;
  const environment = entry?.sys?.environment?.sys?.id ?? defaultEnvironment;

  const getProps = useCallback(
    (fieldId: string): PreviewProps => {
      if (!isDraftMode || !entryId) return EMPTY_PROPS;

      return (ContentfulLivePreview.getProps({
        entryId,
        fieldId,
        locale,
        space,
        environment,
      }) ?? EMPTY_PROPS) as PreviewProps;
    },
    [isDraftMode, entryId, locale, space, environment]
  );

  return { getProps };
}
