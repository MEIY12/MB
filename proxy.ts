/**
 * Locale Proxy (Middleware)
 *
 * Redirects requests without a locale prefix to the default locale.
 * Fetches available locales from /api/locales because Edge Runtime
 * cannot use the Contentful SDK directly.
 *
 * Sets the `x-locale` request header so the root layout can derive `<html lang>`.
 *
 * Also forwards a `?timeline=` query param (Contentful Timeline preview token)
 * onto the `x-contentful-timeline` header, for the same reason: layouts can't
 * read searchParams, but they can read headers. See `lib/contentful/timeline.ts`.
 *
 * Matcher: all paths except /api, /_next, static files, and /_vercel
 */
import { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { DEFAULT_LOCALE } from "@/lib/contentful/config";
import { TIMELINE_HEADER } from "@/lib/contentful/timeline";

/** Request header read by app/layout.tsx to set `<html lang>`. */
export const LOCALE_HEADER = "x-locale";

/** Original pathname for server components that need the active route (e.g. portal nav). */
export const PATHNAME_HEADER = "x-pathname";

/** Avoid a Contentful round-trip on every middleware invocation. */
const LOCALES_CACHE_TTL_MS = 60_000;
let cachedLocales: string[] | null = null;
let localesCacheExpiry = 0;

// =============================================================================
// Helpers
// =============================================================================

/**
 * Fetches locale codes from the server-side API route.
 * Validates response shape and falls back to DEFAULT_LOCALE when the request fails.
 */
async function getLocales(baseUrl: string): Promise<string[]> {
  const now = Date.now();
  if (cachedLocales && now < localesCacheExpiry) {
    return cachedLocales;
  }

  try {
    const localesResponse = await fetch(`${baseUrl}/api/locales`);

    if (!localesResponse.ok) {
      console.error("Error fetching locales: HTTP", localesResponse.status);
      return [DEFAULT_LOCALE];
    }

    const data: unknown = await localesResponse.json();

    if (!Array.isArray(data) || !data.every((item) => typeof item === "string")) {
      console.error("Error fetching locales: unexpected response shape", data);
      return [DEFAULT_LOCALE];
    }

    cachedLocales = data;
    localesCacheExpiry = Date.now() + LOCALES_CACHE_TTL_MS;
    return data;
  } catch (error) {
    console.error("Error fetching locales", error);
    return [DEFAULT_LOCALE];
  }
}

/** Returns the locale prefix from a pathname when present. */
function getLocaleFromPathname(pathname: string, locales: string[]): string | null {
  for (const locale of locales) {
    if (pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`) {
      return locale;
    }
  }
  return null;
}

/** Forwards the request with x-locale (and, when present, x-contentful-timeline) set. */
function nextWithLocale(request: NextRequest, locale: string) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER, locale);
  requestHeaders.set(PATHNAME_HEADER, request.nextUrl.pathname);

  const timeline = request.nextUrl.searchParams.get("timeline");
  if (timeline) {
    requestHeaders.set(TIMELINE_HEADER, timeline);
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

// =============================================================================
// Proxy Handler
// =============================================================================

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Return 404 for .well-known requests we don't handle (e.g. Chrome DevTools)
  if (pathname.startsWith("/.well-known")) {
    return new NextResponse(null, { status: 404 });
  }

  // 2. Check if the pathname already includes a supported locale
  const locales = await getLocales(request.nextUrl.origin);
  const localeFromPath = getLocaleFromPathname(pathname, locales);

  if (localeFromPath) {
    return nextWithLocale(request, localeFromPath);
  }

  // 3. Redirect to default locale — e.g. /products → /en-US/products
  request.nextUrl.pathname = `/${DEFAULT_LOCALE}${pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  matcher: ["/((?!api|trpc|_next|_vercel|.*\\..*).*)", "/.well-known/:path*"],
  // Required because importing DEFAULT_LOCALE from @/lib/contentful pulls in
  // lib/contentful/config.ts at module evaluation time, and Next.js's Edge Runtime
  // bundler flags dynamic imports in that module chain. This opt-out is intentional
  // — there is no dynamic code path at runtime, only a static constant import.
  // Track https://github.com/vercel/next.js/issues for a stable replacement.
  unstable_allowDynamic: ["**"],
};
