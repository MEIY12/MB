import { draftMode } from "next/headers";

import { GlobalSettingsProvider } from "@/components/global-settings";
import { MacroPageShell } from "@/components/macro-site/macro-page-shell";
import { ChannelHotkeys } from "@/components/mobile";
import { OptimizationProvider } from "@/components/optimization";
import {
  DEFAULT_SETTINGS_NAME,
  getMicrocopy,
  getOptimizationPreviewEntries,
  getP13nClientId,
  getP13nEnvironmentId,
  getSettingsByName,
  isP13nEnabled,
} from "@/lib/contentful";
import { getTimelineFromRequest } from "@/lib/contentful/timeline";
import type { TypeGlobalSettings, TypeMicrocopy } from "@/types/contentful";

export const dynamic = "force-dynamic";

type SiteLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

/** Contentful-driven marketing/CMS routes only (not the account portal). */
export default async function CmsSiteLayout({ children, params }: SiteLayoutProps) {
  const { locale } = await params;
  const { isEnabled } = await draftMode();

  const p13nEnabled = isP13nEnabled();
  const showPreviewPanel = p13nEnabled && isEnabled;
  const timeline = await getTimelineFromRequest();
  const [settings, microcopy, previewEntries] = await Promise.all([
    getSettingsByName(DEFAULT_SETTINGS_NAME, locale, isEnabled, timeline),
    getMicrocopy(locale, isEnabled, timeline),
    showPreviewPanel ? getOptimizationPreviewEntries(isEnabled) : Promise.resolve(null),
  ]);

  const typedSettings = settings as TypeGlobalSettings<undefined, string> | null;

  return (
    <OptimizationProvider
      locale={locale}
      isEnabled={p13nEnabled}
      spaceId={getP13nClientId()}
      environmentId={getP13nEnvironmentId()}
      showPreviewPanel={showPreviewPanel}
      previewEntries={previewEntries}
    >
      <GlobalSettingsProvider
        settings={typedSettings}
        microcopy={microcopy as TypeMicrocopy<undefined, string>[]}
      >
        <ChannelHotkeys />
        <MacroPageShell>{children}</MacroPageShell>
      </GlobalSettingsProvider>
    </OptimizationProvider>
  );
}
