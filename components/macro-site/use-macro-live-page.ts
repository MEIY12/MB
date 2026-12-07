"use client";

import { useContentfulLiveUpdates } from "@contentful/live-preview/react";
import type { Entry } from "contentful";
import { useSyncExternalStore } from "react";

import {
  macroHomeLayoutFingerprint,
  macroHomeRevisionFingerprint,
} from "@/lib/macro-home/contentful-map";

const subscribeNoop = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

/**
 * Single live-preview subscription for the Macro home page.
 * Waits until after hydration to subscribe (avoids SSR/client flicker).
 */
export function useMacroLivePage(pageEntry: Entry | null) {
  const hydrated = useSyncExternalStore(subscribeNoop, clientSnapshot, serverSnapshot);

  const livePage = useContentfulLiveUpdates(hydrated && pageEntry ? pageEntry : undefined) as
    Entry | undefined;

  const page = hydrated ? (livePage ?? pageEntry) : pageEntry;

  const layoutFingerprint = macroHomeLayoutFingerprint(page);
  const revisionFingerprint = macroHomeRevisionFingerprint(page);

  return {
    page,
    layoutFingerprint,
    revisionFingerprint,
    hydrated,
  };
}
