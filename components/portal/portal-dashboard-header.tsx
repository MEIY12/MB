import Link from "next/link";

import { PortalIcon } from "./portal-icon";
import { PORTAL_TOP_NAV, activePortalSegment, portalHref } from "./portal-nav-config";
import { SetfPortalLogo } from "./setf-portal-logo";

type PortalDashboardHeaderProps = {
  locale: string;
  pathname: string;
};

export function PortalDashboardHeader({ locale, pathname }: PortalDashboardHeaderProps) {
  const active = activePortalSegment(pathname, locale);

  return (
    <header className="portal-header">
      <div className="portal-header__inner">
        <details className="portal-mobile-menu">
          <summary className="portal-header__menu" aria-label="Menu">
            <PortalIcon name="List" size={22} />
          </summary>
          <nav className="portal-mobile-nav" aria-label="Account">
            <ul>
              {PORTAL_TOP_NAV.map((item) => (
                <li key={item.label}>
                  <Link href={portalHref(locale, item.segment)}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </details>
        <Link href={portalHref(locale, "")} className="portal-header__brand">
          <SetfPortalLogo />
        </Link>
        <nav className="portal-nav" aria-label="Account">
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
        <div className="portal-header__actions">
          <button type="button" className="portal-notify" aria-label="3 notifications">
            <PortalIcon name="Bell" size={20} weight="regular" />
            <span className="portal-notify__badge">3</span>
          </button>
          <button type="button" className="portal-user">
            <span className="portal-user__avatar">JR</span>
            <span className="portal-user__name">Jordan R.</span>
            <PortalIcon name="CaretDown" size={12} className="portal-user__caret" />
          </button>
        </div>
      </div>
    </header>
  );
}
