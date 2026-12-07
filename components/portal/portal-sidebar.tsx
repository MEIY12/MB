"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { cn } from "@/lib/utils";

import { PORTAL_SIDEBAR_NAV, activePortalSegment, portalHref } from "./portal-nav-config";
import { PORTAL_NAVY, PORTAL_SIDEBAR_BG } from "./portal-tokens";

type PortalSidebarProps = {
  className?: string;
  onNavigate?: () => void;
};

export function PortalSidebar({ className, onNavigate }: PortalSidebarProps) {
  const pathname = usePathname();
  const params = useParams();
  const locale = (params.locale as string) ?? "en-US";
  const active = activePortalSegment(pathname, locale);

  return (
    <aside
      className={cn("w-[248px] shrink-0 border-r border-slate-200/80 py-4", className)}
      style={{ backgroundColor: PORTAL_SIDEBAR_BG }}
    >
      <nav aria-label="Self-service navigation" className="px-2">
        <ul className="space-y-0.5">
          {PORTAL_SIDEBAR_NAV.map((item) => {
            const isActive = item.segment === active;
            return (
              <li key={item.label}>
                <Link
                  href={portalHref(locale, item.segment)}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-3 border-l-4 py-2.5 pr-3 pl-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "border-primary text-primary bg-white shadow-sm"
                      : "border-transparent hover:bg-white/70"
                  )}
                  style={!isActive ? { color: `${PORTAL_NAVY}cc` } : undefined}
                >
                  <PhosphorIcon
                    name={item.icon}
                    size={20}
                    weight={isActive ? "fill" : "regular"}
                    className={cn(isActive ? "text-primary" : "text-slate-500")}
                  />
                  <span className="leading-snug">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
