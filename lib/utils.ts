/**
 * General Utilities
 *
 * Shared helper functions used throughout the application.
 * Includes text formatting, date formatting, and slug generation.
 */
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

import { DEFAULT_LOCALE } from "./contentful/config";

// =============================================================================
// Slug Utilities
// =============================================================================

/**
 * Generates a URL-safe slug from text.
 *
 * Converts text to lowercase, replaces spaces with hyphens, and removes
 * special characters. Used internally by {@link createSlugger} for heading IDs.
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Remove special characters
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/-+/g, "-"); // Remove consecutive hyphens
}

/**
 * A slugger instance for generating unique slugs.
 *
 * Tracks previously generated slugs to handle duplicates by appending
 * incrementing numbers. Useful when generating IDs for headings in a
 * document where multiple headings might have the same text.
 */
export interface Slugger {
  /** Generates a unique slug, appending a number if the slug was already used */
  getUniqueSlug: (text: string) => string;
}

/**
 * Creates a unique slug generator that handles duplicate text.
 *
 * Each call to getUniqueSlug with the same text returns a numbered variant.
 * The first occurrence gets no suffix, subsequent ones get -1, -2, etc.
 *
 * @returns A Slugger instance with a getUniqueSlug method
 *
 * @example
 * ```ts
 * const slugger = createSlugger();
 *
 * slugger.getUniqueSlug("Hello")  // => "hello"
 * slugger.getUniqueSlug("Hello")  // => "hello-1"
 * slugger.getUniqueSlug("Hello")  // => "hello-2"
 * slugger.getUniqueSlug("World")  // => "world"
 * ```
 */
export function createSlugger(): Slugger {
  const counts = new Map<string, number>();

  return {
    getUniqueSlug(text: string): string {
      let slug = slugify(text);
      const count = counts.get(slug) ?? 0;
      counts.set(slug, count + 1);

      if (count > 0) {
        slug = `${slug}-${count}`;
      }

      return slug;
    },
  };
}

// =============================================================================
// Class Name Utilities
// =============================================================================

/**
 * Joins truthy class names with spaces.
 *
 * Small stand-in for `clsx` / `classnames` — enough for this codebase's needs
 * without an extra dependency. Ignores `false`, `null`, `undefined`, and `""`.
 *
 * @example
 * ```ts
 * cx("container", condition && "active", className)
 * // => "container active user-supplied"  (or "container user-supplied" when false)
 * ```
 */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Merges class names with Tailwind conflict resolution.
 *
 * Combines `clsx` (conditional class joining) with `tailwind-merge`
 * (resolves conflicting Tailwind utility classes, e.g. `p-2` vs `p-4`).
 * Use this instead of `cx()` whenever a component accepts a `className`
 * prop that should be able to override its own base classes.
 *
 * @example
 * ```ts
 * cn("px-2 py-1", condition && "bg-red-500", className)
 * // => resolves conflicting px/py/bg classes between base and override
 * ```
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// =============================================================================
// URL Utilities
// =============================================================================

/**
 * Builds a URL query string from filter and page parameters.
 *
 * Used for pagination and filtering in listing pages. Only includes
 * page parameter if it's greater than 1 (page 1 is the default).
 *
 * @param options - Object containing optional filter and page values
 * @param options.filter - Optional filter value (e.g., content type)
 * @param options.page - Optional page number (omitted if 1 or less)
 * @returns Query string starting with "?" (empty "?" if no params)
 *
 * @example
 * ```ts
 * buildQueryString({ page: 2 })
 * // => "?page=2"
 *
 * buildQueryString({ filter: "blogPost", page: 1 })
 * // => "?filter=blogPost" (page 1 is omitted)
 *
 * buildQueryString({ filter: "event", page: 3 })
 * // => "?filter=event&page=3"
 *
 * buildQueryString({})
 * // => ""
 * ```
 */
export function buildQueryString(options: { filter?: string; page?: number }): string {
  const params = new URLSearchParams();

  if (options.filter) {
    params.set("filter", options.filter);
  }

  if (options.page && options.page > 1) {
    params.set("page", String(options.page));
  }

  const queryString = params.toString();
  return queryString ? `?${queryString}` : "";
}

// =============================================================================
// Text Formatting
// =============================================================================

/**
 * Strips leading and trailing quotation marks from text.
 *
 * Handles multiple quote styles including straight quotes, curly quotes,
 * guillemets (French quotes), and German-style low quotes.
 *
 * @param text - The text to strip quotes from (can be undefined)
 * @returns The text without surrounding quotes, or empty string if undefined
 *
 * @example
 * ```ts
 * stripQuotes('"Hello World"')
 * // => "Hello World"
 *
 * stripQuotes("«Bonjour»")
 * // => "Bonjour"
 *
 * stripQuotes(""Already quoted"")
 * // => "Already quoted"
 *
 * stripQuotes(undefined)
 * // => ""
 * ```
 */
export function stripQuotes(text: string | undefined): string {
  if (!text) return "";

  return text
    .trim()
    .replace(/^["'"'«»„"]+/, "") // Remove leading quotes
    .replace(/["'"'«»"]+$/, "") // Remove trailing quotes
    .trim();
}

// =============================================================================
// Date Formatting
// =============================================================================

/**
 * Formats an ISO date string into a human-readable format.
 *
 * Uses the browser's Intl API for localization. Output format varies
 * by locale (e.g., "January 22, 2026" for en-US).
 *
 * @param dateString - ISO date string (e.g., "2026-01-22")
 * @param locale - Locale code for formatting (defaults to DEFAULT_LOCALE)
 * @returns Formatted date string
 *
 * @example
 * ```ts
 * formatPublishDate("2026-01-22")
 * // => "January 22, 2026" (en-US)
 *
 * formatPublishDate("2026-01-22", "de-DE")
 * // => "22. Januar 2026"
 *
 * formatPublishDate("2026-01-22", "fr-FR")
 * // => "22 janvier 2026"
 * ```
 */
export function formatPublishDate(dateString: string, locale: string = DEFAULT_LOCALE): string {
  const date = new Date(dateString);

  return date.toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Formats an ISO date string into a human-readable date and time format.
 *
 * Includes the weekday name and time. Used for events where knowing
 * the day of week and time is important. Returns `undefined` for falsy
 * input so callers can pass optional CMS fields without a ternary.
 *
 * @param dateString - ISO date string with time (e.g., "2026-01-22T14:30:00")
 * @param locale - Locale code for formatting (defaults to DEFAULT_LOCALE)
 * @returns Formatted date/time string, or `undefined` if no input
 *
 * @example
 * ```ts
 * formatEventDateTime("2026-01-22T14:30:00")
 * // => "Wednesday, January 22, 2026 at 2:30 PM"
 *
 * formatEventDateTime("2026-01-22T09:00:00", "de-DE")
 * // => "Mittwoch, 22. Januar 2026 um 09:00"
 *
 * formatEventDateTime(undefined)
 * // => undefined
 * ```
 */
export function formatEventDateTime(
  dateString: string | undefined,
  locale: string = DEFAULT_LOCALE
): string | undefined {
  if (!dateString) return undefined;
  const date = new Date(dateString);

  return date.toLocaleDateString(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
