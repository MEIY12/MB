/**
 * Live Preview Provider
 *
 * Client wrapper for Contentful's Live Preview functionality.
 * Enables real-time content updates when editing in Contentful.
 * Also provides draft mode state to client components via context.
 */

"use client";

import { ContentfulLivePreviewProvider } from "@contentful/live-preview/react";
import { createContext, useContext, useEffect, useState } from "react";

// =============================================================================
// Draft Mode Context
// =============================================================================

const DraftModeContext = createContext(false);

type LivePreviewConfig = {
  locale: string;
  space: string;
  environment: string;
};

const LivePreviewConfigContext = createContext<LivePreviewConfig | null>(null);

/**
 * Space, environment, and locale for manual inspector tags (`usePreviewProps`).
 */
export function useLivePreviewConfig() {
  const config = useContext(LivePreviewConfigContext);
  if (!config) {
    throw new Error("useLivePreviewConfig must be used within LivePreviewProvider");
  }
  return config;
}

/**
 * Hook to check if draft mode is currently enabled.
 * Use this in client components that need to conditionally render
 * based on whether the user is previewing draft content.
 */
export function useDraftMode() {
  return useContext(DraftModeContext);
}

/** Bumps when the Contentful editor toggles inspector mode (re-apply manual tags). */
const InspectorSyncContext = createContext(0);

export function useInspectorSyncGeneration() {
  return useContext(InspectorSyncContext);
}

function isLivePreviewEditorMessage(data: unknown): data is { source?: string; method?: string } {
  return typeof data === "object" && data !== null && "source" in data;
}

// =============================================================================
// Types
// =============================================================================

type LivePreviewProviderProps = {
  children: React.ReactNode;
  locale: string;
  isEnabled: boolean;
  space: string;
  environment: string;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Always mounts ContentfulLivePreviewProvider so `useContentfulLiveUpdates` and
 * inspector helpers never throw before init (live updates / inspector off when not in draft).
 */
export function LivePreviewProvider({
  children,
  locale,
  isEnabled,
  space,
  environment,
}: LivePreviewProviderProps) {
  // `ContentfulLivePreviewProvider` calls `ContentfulLivePreview.init()`; a second
  // init in useEffect re-toggled inspector flags and caused flicker in the iframe.

  const config = { locale, space, environment };
  const [inspectorSyncGeneration, setInspectorSyncGeneration] = useState(0);

  useEffect(() => {
    if (!isEnabled || typeof window === "undefined") return;

    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!isLivePreviewEditorMessage(data) || data.source !== "live-preview-editor") return;
      if (data.method === "INSPECTOR_MODE_CHANGED") {
        setInspectorSyncGeneration((n) => n + 1);
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isEnabled]);

  return (
    <DraftModeContext.Provider value={isEnabled}>
      <InspectorSyncContext.Provider value={inspectorSyncGeneration}>
        <LivePreviewConfigContext.Provider value={config}>
          <ContentfulLivePreviewProvider
            locale={locale}
            space={space}
            environment={environment}
            enableInspectorMode={isEnabled}
            enableLiveUpdates={isEnabled}
          >
            {children}
          </ContentfulLivePreviewProvider>
        </LivePreviewConfigContext.Provider>
      </InspectorSyncContext.Provider>
    </DraftModeContext.Provider>
  );
}
