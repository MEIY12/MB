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
import { LivePreviewProvider, PreviewBar } from "@/components/preview";
import { DEFAULT_SETTINGS_NAME, getMicrocopy, getSettingsByName } from "@/lib/contentful";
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

  // 3. Fetch settings and microcopy in parallel
  const [settings, microcopy] = await Promise.all([
    getSettingsByName(DEFAULT_SETTINGS_NAME, locale, isEnabled),
    getMicrocopy(locale, isEnabled),
  ]);

  // 4. Cast settings to the proper type for access
  const typedSettings = settings as TypeGlobalSettings<undefined, string> | null;

  // 5. Render provider tree
  return (
    <LivePreviewProvider locale={locale} isEnabled={isEnabled}>
      <GlobalSettingsProvider
        settings={typedSettings}
        microcopy={microcopy as TypeMicrocopy<undefined, string>[]}
      >
        {isEnabled && <PreviewBar />}
        {children}
      </GlobalSettingsProvider>
    </LivePreviewProvider>
  );
}
