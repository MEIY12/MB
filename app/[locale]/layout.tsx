/**
 * Locale Layout
 *
 * Shared providers for every locale route (settings, microcopy, live preview).
 * Site chrome (nav/footer) lives in `(site)/layout.tsx`; the isolated component
 * preview under `component/` intentionally skips that chrome.
 *
 * Layout: /[locale]/*
 */
import { draftMode } from "next/headers";

import { GlobalSettingsProvider } from "@/components/global-settings";
import { ChannelHotkeys } from "@/components/mobile";
import { OptimizationProvider } from "@/components/optimization";
import { LivePreviewProvider, PreviewBar } from "@/components/preview";
import {
  DEFAULT_SETTINGS_NAME,
  getMicrocopy,
  getOptimizationPreviewEntries,
  getP13nClientId,
  getP13nEnvironmentId,
  getSettingsByName,
  isP13nEnabled,
} from "@/lib/contentful";
// Not re-exported from the barrel — it reads next/headers, which the barrel's
// client-reachable exports (ContentSlugPage → ComponentResolver) can't carry.
import { getTimelineFromRequest } from "@/lib/contentful/timeline";
import type { TypeGlobalSettings, TypeMicrocopy } from "@/types/contentful";

// =============================================================================
// Route Configuration
// =============================================================================

/**
 * Force dynamic rendering for all pages under this layout.
 * Fresh Contentful data on every request.
 * See docs/contentful/caching.md for rationale and optional other paths.
 */
export const dynamic = "force-dynamic";

// =============================================================================
// Types
// =============================================================================

type LocaleLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

// =============================================================================
// Layout Component
// =============================================================================

/**
 * Locale-scoped shell: fetches per-request settings + microcopy and wires the
 * live preview + global settings providers around every child route.
 */
export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  // 1. Extract route params
  const { locale } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled } = await draftMode();

  // 3. Fetch settings, microcopy, and (draft-mode only) preview panel entries in parallel
  const p13nEnabled = isP13nEnabled();
  const showPreviewPanel = p13nEnabled && isEnabled;
  const timeline = await getTimelineFromRequest();
  const [settings, microcopy, previewEntries] = await Promise.all([
    getSettingsByName(DEFAULT_SETTINGS_NAME, locale, isEnabled, timeline),
    getMicrocopy(locale, isEnabled, timeline),
    // Preview panel is draft-mode only (see components/optimization/preview-panel.tsx)
    // — skip the fetch entirely for published-mode page loads.
    showPreviewPanel ? getOptimizationPreviewEntries(isEnabled) : Promise.resolve(null),
  ]);

  // 4. Cast settings to the proper type for access
  const typedSettings = settings as TypeGlobalSettings<undefined, string> | null;

  // 5. Render provider tree
  return (
    <OptimizationProvider
      locale={locale}
      isEnabled={p13nEnabled}
      spaceId={getP13nClientId()}
      environmentId={getP13nEnvironmentId()}
      showPreviewPanel={showPreviewPanel}
      previewEntries={previewEntries}
    >
      <LivePreviewProvider locale={locale} isEnabled={isEnabled}>
        <GlobalSettingsProvider
          settings={typedSettings}
          microcopy={microcopy as TypeMicrocopy<undefined, string>[]}
        >
          {isEnabled && <PreviewBar />}
          {/* Keys 1 / 2 switch between the web and mobile (/mobile) channels */}
          <ChannelHotkeys />
          {children}
        </GlobalSettingsProvider>
      </LivePreviewProvider>
    </OptimizationProvider>
  );
}
