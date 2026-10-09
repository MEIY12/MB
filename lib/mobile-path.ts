/**
 * Mobile Path Helpers
 *
 * The channel (web vs mobile) lives in the URL: `/en-US/blog/x` is web,
 * `/en-US/mobile/blog/x` is mobile. These pure helpers convert between the two
 * and are shared by the hotkeys, the `Link` wrapper, the tab bar, and the
 * enable-draft route. No React / Next imports so it is safe in Route Handlers.
 *
 * Most helpers take a *locale-less* path (`/blog/x`). `splitLocale` peels the
 * locale off a full pathname (`/en-US/blog/x`) first — `proxy.ts` guarantees
 * the first segment is always a locale.
 */

export const MOBILE_PREFIX = "/mobile";

/** Web-only routes: no `/mobile` twin exists. Keep in sync with `app/[locale]/mobile/`. */
const WEB_ONLY_PREFIXES = ["/sitemap", "/component", "/api"];

const matches = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** Splits `/en-US/blog/x` into `{ locale: "en-US", rest: "/blog/x" }`. */
export function splitLocale(pathname: string): { locale: string; rest: string } {
  const [, locale = "", ...segments] = pathname.split("/");
  return { locale, rest: `/${segments.join("/")}`.replace(/\/$/, "") || "/" };
}

/** Whether a locale-less path is already inside the mobile tree. */
export function isMobilePath(path: string): boolean {
  return matches(path, MOBILE_PREFIX);
}

/** Whether a locale-less web path has a mobile twin. */
export function hasMobileView(path: string): boolean {
  return isMobilePath(path) || !WEB_ONLY_PREFIXES.some((prefix) => matches(path, prefix));
}

/** `/blog/x` → `/mobile/blog/x`, `/` → `/mobile`. Unchanged if already mobile or web-only. */
export function toMobilePath(path: string): string {
  if (isMobilePath(path) || !hasMobileView(path)) return path;
  return path === "/" ? MOBILE_PREFIX : `${MOBILE_PREFIX}${path}`;
}

/** `/mobile/blog/x` → `/blog/x`, `/mobile` → `/`. Unchanged if not mobile. */
export function toWebPath(path: string): string {
  if (!isMobilePath(path)) return path;
  return path.slice(MOBILE_PREFIX.length) || "/";
}

/**
 * Href to render for a link shown on `currentPathname` (full, with locale).
 * Inside the mobile tree, internal links stay in it (when the target has a
 * mobile twin). External, protocol-relative, hash, mailto:/tel: links and all
 * links rendered on the web channel pass through untouched.
 */
export function hrefForChannel(href: string, currentPathname: string): string {
  if (!isMobilePath(splitLocale(currentPathname).rest)) return href;
  if (!href.startsWith("/") || href.startsWith("//")) return href;

  const suffixStart = href.search(/[?#]/);
  const path = suffixStart === -1 ? href : href.slice(0, suffixStart);
  const suffix = suffixStart === -1 ? "" : href.slice(suffixStart);
  return toMobilePath(path) + suffix;
}
