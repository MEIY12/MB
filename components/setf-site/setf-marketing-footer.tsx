import Image from "next/image";

import { SETF_ASSETS } from "@/components/portal/portal-assets";

const FOOTER_COLUMNS = [
  {
    heading: "Company",
    links: [
      { label: "About Us", href: "https://www.setf.com/about/about-us" },
      { label: "Corporate Impact", href: "https://www.setf.com/about/corporate-impact" },
      { label: "Licenses", href: "https://www.setf.com/about/licenses" },
      { label: "Privacy Policies", href: "https://www.setf.com/privacy/financial-privacy-policy" },
      { label: "Website Terms & Conditions", href: "https://www.setf.com/terms-conditions/terms" },
    ],
  },
  {
    heading: "Customer Support",
    links: [
      { label: "Help Center", href: "https://www.setf.com/help-center" },
      { label: "Contact Us", href: "https://www.setf.com/contact-us" },
      { label: "Accessibility", href: "https://www.setf.com/accessibility" },
    ],
  },
  {
    heading: "Let's Socialize",
    links: [
      { label: "Driven Magazine", href: "https://www.setf.com/magazine/explore" },
      {
        label: "Find Us On Facebook",
        href: "https://www.facebook.com/southeasttoyotafinance/",
      },
    ],
  },
  {
    heading: "Toyota of North America",
    links: [
      { label: "Local Offers", href: "https://exploretoyota.com/offers/" },
      { label: "Toyota.com", href: "https://www.toyota.com/" },
      { label: "Toyota Owners", href: "https://www.toyota.com/owners/" },
      { label: "ToyotaCare", href: "https://exploresetoyota.com/toyotacare" },
    ],
  },
];

export function SetfMarketingFooter() {
  return (
    <footer className="footer">
      <div className="footer__wrapper container">
        <div className="footer-logo">
          <Image
            src={SETF_ASSETS.logoFooter}
            alt="Southeast Toyota Finance"
            width={200}
            height={36}
            className="footer-logo__image"
          />
          <div className="language__nav__inner mt-4">
            <span>English</span>
            <span>|</span>
            <a href="https://www.setf.com/es/" className="footer-link">
              Español
            </a>
          </div>
        </div>
        <div className="footer-links-grid">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading} className="footer-links">
              <p className="footer-links__heading">{col.heading}</p>
              <ul className="footer-links__list">
                {col.links.map((link) => (
                  <li key={link.label} className="footer-links__item">
                    <a
                      href={link.href}
                      className="footer-link"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="footer-copy container">
        <p className="footer-disclaimer">
          © Copyright 2026 Southeast Toyota Finance, a d/b/a of World Omni Financial Corp. All
          rights reserved.
        </p>
      </div>
    </footer>
  );
}
