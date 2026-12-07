"use client";

import type { Entry } from "contentful";
import { useMemo } from "react";

import { usePreviewProps } from "@/components/preview";
import type { MacroPreviewEntry } from "@/lib/macro-home/contentful-map";

type InspectSource = MacroPreviewEntry | Entry | null | undefined;

/**
 * Manual inspector tags for a Contentful entry (field ids passed to `getProps`).
 * Uses entry id only so tags stay stable across CPA object identity churn.
 */
export function useMacroInspect(preview: InspectSource) {
  const entryId = preview?.sys?.id;

  const taggable = useMemo(() => (entryId ? { sys: { id: entryId } } : null), [entryId]);

  return usePreviewProps(taggable);
}
