/**
 * Contentful Timeline Preview
 *
 * Reads the Contentful Timeline preview token forwarded from the query string.
 * Layouts cannot access `searchParams`, so `proxy.ts` copies `?timeline=` onto
 * this header — same trick used for locale (see `LOCALE_HEADER` in `proxy.ts`).
 */
import { headers } from "next/headers";
import { cache } from "react";

/** Request header set by `proxy.ts` when the request URL includes `?timeline=`. */
export const TIMELINE_HEADER = "x-contentful-timeline";

/**
 * Fetches the Contentful Timeline preview token for the current request.
 *
 * Wrapped in React's cache() so layout.tsx and page.tsx can both call this
 * without re-reading headers twice per request.
 */
export const getTimelineFromRequest = cache(async (): Promise<string | undefined> => {
  const value = (await headers()).get(TIMELINE_HEADER);
  return value ?? undefined;
});
