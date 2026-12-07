"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

import {
  PORTAL_TOP_NAV,
  activePortalSegment,
  portalHref,
} from "@/components/portal/portal-nav-config";

/** Logged-in account sections (sits under the public SETF header). */
export function PortalAccountTopNav() {
  const pathname = usePathname();
  const params = useParams();
  const locale = (params.locale as string) ?? "en-US";
  const active = activePortalSegment(pathname, locale);

  return (
    <nav className="portal-account-nav" aria-label="My account">
      <ul>
        {PORTAL_TOP_NAV.map((item) => (
          <li key={item.label}>
            <Link
              href={portalHref(locale, item.segment)}
              className={item.segment === active ? "is-active" : undefined}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
