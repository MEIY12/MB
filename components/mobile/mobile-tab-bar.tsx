/**
 * Mobile Tab Bar
 *
 * Floating pill navigation for the mobile route, driven by the `mobileNavigation`
 * field on the globalSettings entry (up to 5 link / navigationItem
 * entries). Renders nothing when the field is empty.
 *
 * Reads settings from `GlobalSettingsProvider` (already fetched by the locale
 * layout), resolves each entry with the same helpers the web nav uses, and
 * lets the `Link` wrapper keep taps inside `/mobile`.
 */

"use client";

import type { Entry } from "contentful";
import { usePathname } from "next/navigation";

import { useGlobalSettings } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { Link } from "@/components/ui/link";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { filterValidEntries, getNavItemData } from "@/lib/contentful";
import { splitLocale, toWebPath } from "@/lib/mobile-path";
import { cn } from "@/lib/utils";

export function MobileTabBar() {
  const { settings } = useGlobalSettings();
  const pathname = usePathname();
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps(settings);

  const items = filterValidEntries(settings?.fields.mobileNavigation);
  if (items.length === 0) return null;

  // Compare in web-path space so "/mobile/blog/x" highlights the "/blog" tab.
  const currentPath = toWebPath(splitLocale(pathname).rest);

  return (
    <nav
      aria-label="Mobile"
      className="sticky bottom-0 z-50 mt-auto px-3 pb-4"
      {...getProps("mobileNavigation")}
    >
      <ul className="bg-background/80 border-border flex rounded-full border p-1.5 shadow-lg backdrop-blur-md">
        {items.map((entry: Entry) => {
          const { label, href, icon } = getNavItemData(entry);
          if (!label || !href) return null;

          // Unresolved targets come back as "#": never active. Otherwise match the exact
          // path or a child of it ("/blog" is active on "/blog/post", not "/blog-archive").
          const hrefPath = href.split(/[?#]/)[0];
          const isActive =
            hrefPath !== "" &&
            (hrefPath === "/"
              ? currentPath === "/"
              : currentPath === hrefPath || currentPath.startsWith(`${hrefPath}/`));

          return (
            <li key={entry.sys.id} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-0.5 rounded-full px-1 py-2 text-xs transition-colors",
                  isActive ? "bg-muted text-primary" : "text-foreground"
                )}
              >
                {icon && (
                  <PhosphorIcon
                    name={icon.componentName}
                    weight={isActive ? "fill" : icon.weight}
                    size={22}
                  />
                )}
                <span className="max-w-full truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
