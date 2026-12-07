import Link from "next/link";

import { SETF_PORTAL_IMAGES } from "./portal-assets";
import { PortalIcon } from "./portal-icon";
import { PORTAL_TOP_NAV, activePortalSegment, portalHref } from "./portal-nav-config";

type SetfHeaderProps = {
  locale: string;
  pathname: string;
};

export function SetfHeader({ locale, pathname }: SetfHeaderProps) {
  const active = activePortalSegment(pathname, locale);

  return (
    <header className="setf-header">
      <div className="setf-header__inner">
        <details className="setf-header__mobile">
          <summary className="setf-header__menu-btn" aria-label="Menu">
            <PortalIcon name="List" size={22} />
          </summary>
          <nav className="setf-header__mobile-panel" aria-label="Account">
            <ul>
              {PORTAL_TOP_NAV.map((item) => (
                <li key={item.label}>
                  <Link href={portalHref(locale, item.segment)}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </details>

        <Link href={portalHref(locale, "")} className="setf-header__logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SETF_PORTAL_IMAGES.logo}
            alt="Southeast Toyota Finance"
            width={186}
            height={36}
            decoding="async"
          />
        </Link>

        <nav className="setf-header__nav" aria-label="Account">
          <ul>
            {PORTAL_TOP_NAV.map((item) => (
              <li key={item.label}>
                <Link
                  href={portalHref(locale, item.segment)}
                  data-active={item.segment === active ? true : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="setf-header__actions">
          <button type="button" className="setf-header__bell" aria-label="3 notifications">
            <PortalIcon name="Bell" size={20} />
            <span className="setf-header__badge">3</span>
          </button>
          <button type="button" className="setf-header__user">
            <span className="setf-header__avatar">JR</span>
            <span className="setf-header__username">Jordan R.</span>
            <PortalIcon name="CaretDown" size={12} />
          </button>
        </div>
      </div>
    </header>
  );
}
