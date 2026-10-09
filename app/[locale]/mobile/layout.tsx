/**
 * Mobile Layout
 *
 * Phone-sized preview of the site: the same content and routes as `(site)`,
 * rendered inside an iPhone frame with a bottom tab bar instead of the nav and
 * footer. Lives outside `(site)` so desktop chrome never mounts here, but still
 * inherits every provider from `app/[locale]/layout.tsx` (settings, live
 * preview, personalization).
 *
 * `RenderModeProvider value="mobile"` makes `ComponentResolver` prefer each
 * content type's `mobile` layouts. See `docs/patterns/mobile-preview.md`.
 *
 * Layout: /[locale]/mobile/*
 */
import { draftMode } from "next/headers";

import { MobileTabBar } from "@/components/mobile/mobile-tab-bar";
import { PhoneFrame } from "@/components/mobile/phone-frame";
import { ComponentResolver } from "@/components/rendering";
import { DEFAULT_SETTINGS_NAME, getSettingsByName } from "@/lib/contentful";
import { getTimelineFromRequest } from "@/lib/contentful/timeline";
import { RenderModeProvider } from "@/lib/render-mode";
import type { TypeGlobalSettings } from "@/types/contentful";

import layoutStyles from "../locale-layout.module.css";

type MobileLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function MobileLayout({ children, params }: MobileLayoutProps) {
  // 1. Extract route params
  const { locale } = await params;

  // 2. Check preview mode + timeline — same args as the locale layout, so cache() dedupes
  const { isEnabled } = await draftMode();
  const timeline = await getTimelineFromRequest();

  // 3. Fetch settings (announcements)
  const settings = (await getSettingsByName(
    DEFAULT_SETTINGS_NAME,
    locale,
    isEnabled,
    timeline
  )) as TypeGlobalSettings<undefined, string> | null;
  const announcements = settings?.fields.announcement ?? [];

  // 4. Render inside the phone frame: announcements, page, tab bar
  return (
    <PhoneFrame>
      <RenderModeProvider value="mobile">
        {/* No top padding: the first item paints under the Dynamic Island and
            globals.css (section 7) pushes only its content below it. */}
        <div
          className="flex min-h-full flex-col"
          data-has-announcement={announcements.length > 0 || undefined}
        >
          {announcements.length > 0 && (
            // Edge to edge on purpose — no .container wrapper
            <div data-slot="mobile-announcements">
              {announcements.map((item) => (
                <ComponentResolver key={item.sys.id} data={item} />
              ))}
            </div>
          )}
          <main className={layoutStyles.main}>{children}</main>
          <MobileTabBar />
        </div>
      </RenderModeProvider>
    </PhoneFrame>
  );
}
