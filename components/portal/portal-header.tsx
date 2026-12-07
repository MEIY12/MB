"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { cn } from "@/lib/utils";

import { PORTAL_TOP_NAV, activePortalSegment, portalHref } from "./portal-nav-config";
import { PORTAL_NAVY } from "./portal-tokens";
import { PortalToyotaMark } from "./portal-toyota-mark";
import { PortalUserMenu } from "./portal-user-menu";

export function PortalHeader({ onOpenMenu }: { onOpenMenu?: () => void }) {
  const pathname = usePathname();
  const params = useParams();
  const locale = (params.locale as string) ?? "en-US";
  const active = activePortalSegment(pathname, locale);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white shadow-sm">
      <div className="flex h-[60px] items-center gap-4 px-4 lg:px-6">
        <button
          type="button"
          className="rounded-md p-2 hover:bg-slate-100 lg:hidden"
          onClick={onOpenMenu}
          aria-label="Open menu"
        >
          <PhosphorIcon name="List" size={22} className="text-[#002c5f]" />
        </button>
        <Link href={portalHref(locale, "")} className="shrink-0">
          <PortalToyotaMark />
        </Link>
        <nav className="hidden flex-1 justify-center lg:flex" aria-label="Account sections">
          <ul className="flex items-stretch gap-6">
            {PORTAL_TOP_NAV.map((item) => {
              const isActive = item.segment === active;
              return (
                <li key={item.label}>
                  <Link
                    href={portalHref(locale, item.segment)}
                    className={cn(
                      "relative flex h-[60px] items-center px-1 text-sm font-medium transition-colors",
                      isActive ? "text-primary" : "hover:text-primary/80"
                    )}
                    style={!isActive ? { color: PORTAL_NAVY } : undefined}
                  >
                    {item.label}
                    {isActive && (
                      <span className="bg-primary absolute right-0 bottom-0 left-0 h-[3px] rounded-t-sm" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            className="relative rounded-full p-2.5 hover:bg-slate-100"
            aria-label="Notifications"
          >
            <PhosphorIcon name="Bell" size={22} className="text-[#002c5f]" />
            <span
              className="absolute top-2 right-2 size-2 rounded-full ring-2 ring-white"
              style={{ backgroundColor: "#eb0a1e" }}
            />
          </button>
          <PortalUserMenu />
        </div>
      </div>
    </header>
  );
}
