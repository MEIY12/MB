type IconName = string;

export type PortalNavItem = {
  label: string;
  segment: string;
  icon: IconName;
  description?: string;
};

/** Top bar — high-level account areas */
export const PORTAL_TOP_NAV: PortalNavItem[] = [
  { label: "Dashboard", segment: "", icon: "SquaresFour" },
  { label: "Payments", segment: "payments", icon: "CurrencyDollar" },
  { label: "Statements", segment: "statements", icon: "FileText" },
  { label: "My Vehicle", segment: "account", icon: "Car" },
  { label: "Help Center", segment: "help", icon: "Question" },
];

/** Left sidebar — self-service task paths */
export const PORTAL_SIDEBAR_NAV: PortalNavItem[] = [
  { label: "Overview", segment: "", icon: "House" },
  { label: "Make a Payment", segment: "payments", icon: "CurrencyDollar" },
  { label: "Auto Pay", segment: "auto-pay", icon: "ArrowsClockwise" },
  { label: "Payment History", segment: "payment-history", icon: "ClockCounterClockwise" },
  {
    label: "Statements & Documents",
    segment: "statements",
    icon: "FileText",
  },
  { label: "Account Details", segment: "account", icon: "IdentificationCard" },
  { label: "Alerts & Preferences", segment: "alerts", icon: "Bell" },
  { label: "Secure Messages", segment: "messages", icon: "ShieldCheck" },
  { label: "Help & Support", segment: "help", icon: "Question" },
];

/** @deprecated Items merged into PORTAL_SIDEBAR_NAV */
export const PORTAL_SIDEBAR_SECONDARY: PortalNavItem[] = [];

export function portalHref(locale: string, segment: string) {
  if (!segment) return `/${locale}`;
  return `/${locale}/${segment}`;
}

export function activePortalSegment(pathname: string, locale: string): string {
  const prefix = `/${locale}`;
  if (pathname === prefix || pathname === `${prefix}/`) return "";
  if (!pathname.startsWith(`${prefix}/`)) return "";
  const rest = pathname.slice(prefix.length + 1).split("/")[0] ?? "";
  return rest;
}
