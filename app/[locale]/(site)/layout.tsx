/**
 * Site Layout
 *
 * Nav, announcements, main, and footer for normal pages.
 * Route group `(site)` does not appear in the URL — `/[locale]/blog/...` still works.
 * Component preview lives outside this group so it never mounts site chrome.
 *
 * Layout: /[locale]/* (except /component/*)
 */
import { draftMode } from "next/headers";

import { Footer } from "@/components/footer";
import { NavBar } from "@/components/nav-bar";
import { ComponentResolver } from "@/components/rendering";
import { DEFAULT_SETTINGS_NAME, getSettingsByName } from "@/lib/contentful";
import type { TypeGlobalSettings } from "@/types/contentful";

import layoutStyles from "../locale-layout.module.css";

// =============================================================================
// Types
// =============================================================================

type SiteLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

// =============================================================================
// Layout Component
// =============================================================================

/**
 * Renders the shared page chrome (announcements, nav, footer) around every
 * `(site)` route.
 */
export default async function SiteLayout({ children, params }: SiteLayoutProps) {
  // 1. Extract route params
  const { locale } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled } = await draftMode();

  // 3. Fetch settings — same query as the parent locale layout, React cache() returns the same result
  const settings = await getSettingsByName(DEFAULT_SETTINGS_NAME, locale, isEnabled);
  const typedSettings = settings as TypeGlobalSettings<undefined, string> | null;

  // 4. Render announcement (if any), nav, main, footer
  return (
    <>
      {typedSettings?.fields.announcement?.length &&
        typedSettings?.fields.announcement?.length > 0 && (
          <div className="container" style={{ paddingTop: "0.5rem", paddingBottom: "0.5rem" }}>
            {typedSettings.fields.announcement.map((item) => (
              <ComponentResolver key={item.sys.id} data={item} />
            ))}
          </div>
        )}
      <NavBar settings={typedSettings} />
      <main className={layoutStyles.main}>{children}</main>
      <Footer settings={typedSettings} />
    </>
  );
}
