/**
 * Table of Contents Utilities
 *
 * Helpers for building a rich-text table of contents: extracts headings from a
 * Contentful `Document` and tracks the active heading via IntersectionObserver.
 */
"use client";
import { BLOCKS, type Document } from "@contentful/rich-text-types";
import { useEffect, useState } from "react";

import { createSlugger } from "@/lib/utils";

/** Rich-text heading item with anchor id, display text, and heading level. */
export interface TocItem {
  id: string;
  text: string;
  level: number;
}

/**
 * Extracts headings within the given level range from a rich-text `Document`
 * into TOC items with unique slug IDs.
 */
export function extractHeadings(document: Document, minLevel = 2, maxLevel = 4): TocItem[] {
  const headingBlockTypes: Record<string, number> = {
    [BLOCKS.HEADING_1]: 1,
    [BLOCKS.HEADING_2]: 2,
    [BLOCKS.HEADING_3]: 3,
    [BLOCKS.HEADING_4]: 4,
    [BLOCKS.HEADING_5]: 5,
    [BLOCKS.HEADING_6]: 6,
  };

  const slugger = createSlugger();

  return document.content
    .filter((node) => {
      const level = headingBlockTypes[node.nodeType];
      return level !== undefined && level >= minLevel && level <= maxLevel;
    })
    .map((node) => {
      const text = node.content
        .filter((child) => child.nodeType === "text")
        .map((child) => (child as { value: string }).value)
        .join("");
      return { id: slugger.getUniqueSlug(text), text, level: headingBlockTypes[node.nodeType] };
    });
}

/**
 * Tracks which heading is currently in view via IntersectionObserver.
 * Returns the id of the topmost visible heading (accounting for fixed header).
 */
export function useActiveHeading(headingIds: string[]): string | null {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (headingIds.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries.filter((entry) => entry.isIntersecting);
        if (visibleEntries.length > 0) {
          const sortedByPosition = visibleEntries.sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          );
          setActiveId(sortedByPosition[0].target.id);
        }
      },
      {
        // -80px top: accounts for fixed header height; -70% bottom: only top 30% of viewport triggers
        rootMargin: "-80px 0px -70% 0px",
        threshold: 0,
      }
    );

    headingIds.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [headingIds]);

  return activeId;
}
