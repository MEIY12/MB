"use client";

import type { Entry } from "contentful";
import { useMemo } from "react";

import { usePreviewProps } from "@/components/preview";
import { type MacroPreviewEntry, resolveEntryOnPage } from "@/lib/macro-home/contentful-map";

type InspectSource = MacroPreviewEntry | Entry | null | undefined;

function inspectorEntry(
  source: InspectSource
): {
  sys: { id: string; space?: { sys?: { id?: string } }; environment?: { sys?: { id?: string } } };
} | null {
  if (!source?.sys?.id) return null;
  return {
    sys: {
      id: source.sys.id,
      space: source.sys.space,
      environment: source.sys.environment,
    },
  };
}

/**
 * Prefer resolved CPA entries on the page tree so inspector gets full `sys`.
 */
export function useMacroInspect(preview: InspectSource, page: Entry | null) {
  const previewId = preview?.sys?.id;

  const taggable = useMemo(() => {
    if (previewId && page) {
      const resolved = resolveEntryOnPage(page, previewId);
      const fromResolved = inspectorEntry(resolved);
      if (fromResolved) return fromResolved;
    }
    return inspectorEntry(preview);
  }, [previewId, page, preview]);

  return usePreviewProps(taggable);
}
