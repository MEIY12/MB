"use client";

import { useContentfulLiveUpdates } from "@contentful/live-preview/react";
import type { Entry } from "contentful";
import { useMemo, useSyncExternalStore } from "react";

import {
  macroHomeLayoutFingerprint,
  macroHomeRevisionFingerprint,
} from "@/lib/macro-home/contentful-map";

/** Defer CPA live subscription until after first paint (avoids SSR → live layout jump). */
let liveSubscribeReady = false;
const liveSubscribeListeners = new Set<() => void>();

function subscribeLiveReady(onStoreChange: () => void) {
  liveSubscribeListeners.add(onStoreChange);
  if (typeof window !== "undefined" && !liveSubscribeReady) {
    requestAnimationFrame(() => {
      if (liveSubscribeReady) return;
      liveSubscribeReady = true;
      liveSubscribeListeners.forEach((listener) => listener());
    });
  }
  return () => {
    liveSubscribeListeners.delete(onStoreChange);
  };
}

function getLiveSubscribeSnapshot() {
  return liveSubscribeReady;
}

function getLiveSubscribeServerSnapshot() {
  return false;
}

/**
 * Single live-preview subscription for the Macro home page.
 * Keeps a stable `page` reference until layout/revision fingerprints change.
 */
export function useMacroLivePage(pageEntry: Entry | null) {
  const subscribeLive = useSyncExternalStore(
    subscribeLiveReady,
    getLiveSubscribeSnapshot,
    getLiveSubscribeServerSnapshot
  );

  const livePage = useContentfulLiveUpdates(pageEntry ?? undefined, {
    skip: !subscribeLive || !pageEntry,
  }) as Entry | undefined;

  const candidate = subscribeLive && pageEntry ? (livePage ?? pageEntry) : pageEntry;

  const layoutFingerprint = macroHomeLayoutFingerprint(candidate);
  const revisionFingerprint = macroHomeRevisionFingerprint(candidate);
  const contentKey = `${layoutFingerprint}\u0000${revisionFingerprint}`;

  const page = useMemo(
    () => candidate,
    // Only swap the page object when editor-visible content actually changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `candidate` intentionally omitted.
    [contentKey]
  );

  return {
    page,
    layoutFingerprint,
    revisionFingerprint,
    subscribeLive,
  };
}
