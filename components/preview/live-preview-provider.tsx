/**
 * Live Preview Provider
 *
 * Client wrapper for Contentful's Live Preview functionality.
 * Enables real-time content updates when editing in Contentful.
 * Also provides draft mode state to client components via context.
 */

"use client";

import { ContentfulLivePreviewProvider } from "@contentful/live-preview/react";
import { createContext, useContext } from "react";

// =============================================================================
// Draft Mode Context
// =============================================================================

const DraftModeContext = createContext(false);

/**
 * Hook to check if draft mode is currently enabled.
 * Use this in client components that need to conditionally render
 * based on whether the user is previewing draft content.
 *
 * @returns true if draft mode is enabled, false otherwise
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const isDraftMode = useDraftMode();
 *   if (!isDraftMode) return null;
 *   return <div>Debug info only visible in draft mode</div>;
 * }
 * ```
 */
export function useDraftMode() {
  return useContext(DraftModeContext);
}

// =============================================================================
// Types
// =============================================================================

type LivePreviewProviderProps = {
  children: React.ReactNode;
  locale: string;
  isEnabled: boolean;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Wraps the Contentful Live Preview provider for use in server components.
 * When enabled, content changes in Contentful appear instantly without refresh.
 * Also exposes draft mode state via DraftModeContext for client components.
 */
export function LivePreviewProvider({ children, locale, isEnabled }: LivePreviewProviderProps) {
  return (
    <DraftModeContext.Provider value={isEnabled}>
      <ContentfulLivePreviewProvider
        locale={locale}
        enableInspectorMode={isEnabled}
        enableLiveUpdates={isEnabled}
      >
        {children}
      </ContentfulLivePreviewProvider>
    </DraftModeContext.Provider>
  );
}
