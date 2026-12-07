/** Account portal demo routes — static UI, no Contentful page shell. */
const PORTAL_SEGMENTS = new Set([
  "help",
  "payments",
  "statements",
  "account",
  "messages",
  "auto-pay",
  "payment-history",
  "alerts",
]);

/**
 * True for SETF customer portal pages (dashboard + account tools), not CMS/blog routes
 * that still live under `(site)`.
 */
export function isPortalShellRoute(pathname: string, locale: string): boolean {
  const normalized = pathname.replace(/\/$/, "") || "/";
  const prefix = `/${locale}`;
  if (!normalized.startsWith(prefix)) return false;

  const remainder = normalized.slice(prefix.length).replace(/^\//, "");
  if (!remainder) return true;

  const firstSegment = remainder.split("/")[0] ?? "";
  return PORTAL_SEGMENTS.has(firstSegment);
}
