"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { SETF_ASSETS } from "@/components/portal/portal-assets";
import { PortalUserMenu } from "@/components/portal/portal-user-menu";

const PUBLIC_NAV = [
  { label: "Resources", href: "https://www.setf.com/payments/how-to-pay" },
  { label: "Offers & Programs", href: "https://www.setf.com/offers" },
  { label: "Vehicle Services", href: "https://www.setf.com/vehicle-services" },
  { label: "Help Center", href: "https://www.setf.com/help-center" },
  { label: "Contact Us", href: "https://www.setf.com/contact-us" },
];

type SetfMarketingHeaderProps = {
  /** Logged-in demo: hamburger opens account sidebar instead of marketing links. */
  onAccountMenuClick?: () => void;
};

export function SetfMarketingHeader({ onAccountMenuClick }: SetfMarketingHeaderProps) {
  const locale = (useParams().locale as string) ?? "en-US";
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="header">
      <div className="container">
        <div className="header__wrapper">
          <button
            type="button"
            className="nav-trigger"
            aria-label="Open navigation"
            onClick={() => {
              if (onAccountMenuClick) {
                onAccountMenuClick();
                return;
              }
              setMobileOpen((o) => !o);
            }}
          >
            <span className="nav-trigger__icon" />
          </button>
          <div className="logo">
            <Link href={`/${locale}`} className="logo__link">
              <Image
                src={SETF_ASSETS.logoHeader}
                alt="Southeast Toyota Finance"
                width={220}
                height={40}
                className="logo__image"
                priority
              />
            </Link>
          </div>
          <nav className="primary-nav" aria-label="Southeast Toyota Finance">
            <ul className="menu">
              {PUBLIC_NAV.map((item) => (
                <li key={item.label} className="menu__item">
                  <a
                    className="nav-link"
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="nav-button__label">{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <nav className="account-nav" aria-label="Account">
            <PortalUserMenu />
          </nav>
        </div>
        {mobileOpen && (
          <ul className="menu border-t border-gray-200 py-2 lg:hidden">
            {PUBLIC_NAV.map((item) => (
              <li key={item.label}>
                <a
                  className="nav-link block w-full"
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="language__container container">
        <div className="language__desktop">
          <div className="language__nav__inner">
            <span>EN</span>
            <span>|</span>
            <a href="https://www.setf.com/es/" className="nav-link" style={{ padding: 0 }}>
              ES
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
