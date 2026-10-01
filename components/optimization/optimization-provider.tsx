/**
 * Optimization Provider
 *
 * Client wrapper for Contentful's Optimization SDK (personalization + analytics).
 * Renders nothing but `children` when disabled, so this feature is opt-in
 * per-demo-fork. Also exposes an `isP13nEnabled` flag via context so other
 * client components (e.g. `OptimizedEntryWrapper`, merge tags) know whether
 * the SDK is mounted.
 *
 * `isEnabled`/`spaceId`/`environmentId` are passed in as props, computed
 * server-side by the caller (see `app/[locale]/layout.tsx`) from
 * `ENABLE_CONTENTFUL_P13N`/`CONTENTFUL_SPACE_ID`/`CONTENTFUL_ENVIRONMENT_ID`.
 * Reading those env vars directly inside this "use client" component would
 * cause a hydration mismatch: unlike `NEXT_PUBLIC_*` vars, they aren't
 * inlined into the browser bundle, so `process.env` would see them on the
 * server (during SSR) but not in the browser (after hydration) — the same
 * reason `LivePreviewProvider` takes `isEnabled` as a prop rather than
 * reading draft mode itself.
 */

"use client";

import { OptimizationRoot } from "@contentful/optimization-react-web";
import { NextAppAutoPageTracker } from "@contentful/optimization-react-web/router/next-app";
import type { EntryCollection, EntrySkeletonType } from "contentful";
import { createContext, useContext } from "react";

import { PreviewPanel } from "./preview-panel";
import { PreviewPanelHotkeys } from "./preview-panel-hotkeys";

// =============================================================================
// Context
// =============================================================================

const P13nEnabledContext = createContext(false);

/**
 * Hook to check if the Optimization SDK is active.
 * Safe to call outside the provider — defaults to `false` rather than throwing,
 * matching `useDraftMode()`'s pattern in `components/preview`.
 *
 * @example
 * ```tsx
 * const isP13nEnabled = useIsP13nEnabled();
 * if (!isP13nEnabled) return <>{fallbackText}</>;
 * ```
 */
export function useIsP13nEnabled() {
  return useContext(P13nEnabledContext);
}

// =============================================================================
// Types
// =============================================================================

type OptimizationProviderProps = {
  children: React.ReactNode;
  locale: string;
  /** Whether the Optimization SDK should mount (from `isP13nEnabled()`, server-side). */
  isEnabled: boolean;
  /** Optimization SDK space identifier (from `getP13nClientId()`, server-side). */
  spaceId: string;
  /** Optimization SDK environment slug (from `getP13nEnvironmentId()`, server-side). */
  environmentId: string;
  /**
   * `nt_audience`/`nt_experience` entries for the preview panel, and whether
   * to show it. Pass `null` (and set `showPreviewPanel: false`) outside draft
   * mode — the panel is a development/staging tool, not something to ship to
   * production visitors. See `components/optimization/preview-panel.tsx`.
   */
  showPreviewPanel: boolean;
  previewEntries: {
    audiences: EntryCollection<EntrySkeletonType>;
    experiences: EntryCollection<EntrySkeletonType>;
  } | null;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Mounts the Contentful Optimization SDK (client-only: resolves variants and
 * fires view/click/hover analytics after hydration). Renders `children`
 * unchanged when `isEnabled` is false.
 */
export function OptimizationProvider({
  children,
  locale,
  isEnabled,
  spaceId,
  environmentId,
  showPreviewPanel,
  previewEntries,
}: OptimizationProviderProps) {
  if (!isEnabled) {
    return children;
  }

  return (
    <OptimizationRoot
      spaceId={spaceId}
      environment={environmentId}
      locale={locale}
      defaults={{ consent: true }}
    >
      <NextAppAutoPageTracker />
      <P13nEnabledContext.Provider value={true}>
        {showPreviewPanel && previewEntries && (
          <>
            <PreviewPanel
              audiences={previewEntries.audiences}
              experiences={previewEntries.experiences}
            />
            <PreviewPanelHotkeys />
          </>
        )}
        {children}
      </P13nEnabledContext.Provider>
    </OptimizationRoot>
  );
}
