/**
 * Page Helper Utilities
 *
 * Helpers for building consistent generateMetadata functions across routes:
 * - Slug routes (`buildContentPageMetadata`) — single content type + slug
 * - Catch-all routes (`buildPageByPathMetadata`) — uniquePage / contentHub by path
 *
 * Both delegate to {@link buildMetadata} in `./seo.ts` for SEO field mapping.
 *
 * =============================================================================
 * USAGE
 * =============================================================================
 *
 * Instead of duplicating 20+ lines of generateMetadata logic in each page:
 *
 * ```tsx
 * // Before (repeated in every page file):
 * export async function generateMetadata({ params }) {
 *   const { locale, slug } = await params;
 *   const { isEnabled: isPreview } = await draftMode();
 *   const [data, settings] = await Promise.all([...]);
 *   // ... more boilerplate
 * }
 * ```
 *
 * Use the helper function:
 *
 * ```tsx
 * // After (much shorter):
 * export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
 *   const { locale, slug } = await params;
 *   const { isEnabled } = await draftMode();
 *   return buildContentPageMetadata("blogPost", slug, locale, isEnabled);
 * }
 *
 * // Catch-all route:
 * export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
 *   const { locale, slug } = await params;
 *   const pathSegments = slug?.length ? slug : ["home"];
 *   const { isEnabled } = await draftMode();
 *   return buildPageByPathMetadata(pathSegments, locale, isEnabled);
 * }
 * ```
 */
import type { Metadata } from "next";

import type { TypeSeo } from "@/types/contentful";

import { DEFAULT_SETTINGS_NAME } from "./config";
import { getContentBySlug, getPageByPath, getSettingsByName } from "./queries";
import { buildMetadata } from "./seo";
import { formatPersonName } from "./utils";

// =============================================================================
// Internal Types
// =============================================================================

/** Resolved SEO entry type used for type assertions */
type ResolvedSeo = TypeSeo<undefined, string>;

// =============================================================================
// Types
// =============================================================================

/** Options for configuring content slug page metadata generation */
type ContentPageMetadataOptions = {
  /**
   * The field name to use for the page title.
   * Defaults to "title", but some content types use different fields
   * (e.g., "locationName" for locations).
   */
  titleField?: string;

  /**
   * The site name in global settings.
   * Defaults to {@link DEFAULT_SETTINGS_NAME}.
   */
  settingsName?: string;
};

// =============================================================================
// Helper Functions
// =============================================================================

/** Resolves the page title from entry fields based on content type. */
function resolveEntryTitle(
  contentType: string,
  fields: Record<string, unknown> | undefined,
  titleField: string
): string | undefined {
  if (!fields) return undefined;

  if (contentType === "person") {
    const firstName = fields.firstName as string | undefined;
    const lastName = fields.lastName as string | undefined;
    if (firstName && lastName) {
      return formatPersonName(firstName, lastName);
    }
    return undefined;
  }

  return fields[titleField] as string | undefined;
}

/** Wires a resolved entry + settings into {@link buildMetadata}. Returns {} when entry is missing. */
function buildMetadataFromEntry(
  entry: { fields: Record<string, unknown> } | null | undefined,
  settings: { fields: Record<string, unknown> } | null | undefined,
  entryTitle: string | undefined
): Metadata {
  if (!entry) {
    return {};
  }

  const entrySeo = entry.fields.seoMetadata as ResolvedSeo | undefined;
  const defaultSeo = settings?.fields?.defaultSeoMetadata as ResolvedSeo | undefined;
  const siteName = settings?.fields?.siteName as string | undefined;

  return buildMetadata({
    entrySeo,
    defaultSeo,
    entryTitle,
    siteName,
  });
}

/**
 * Builds metadata for a content-type page.
 *
 * This helper reduces the ~20 lines of boilerplate in each page's generateMetadata
 * to a single function call. It:
 * - Fetches content and settings in parallel
 * - Returns empty metadata when the entry does not exist (404 routes)
 * - Applies entry-specific SEO with fallback to default SEO when the entry exists
 * - Returns a Next.js Metadata object
 *
 * @param contentType - The Contentful content type ID (e.g., "blogPost", "caseStudy")
 * @param slug - The entry's slug
 * @param locale - The locale code
 * @param preview - Whether to use preview/draft mode
 * @param timeline - Optional Contentful Timeline preview token for a scheduled Release
 * @param options - Optional configuration for title field and settings name
 * @returns A Next.js Metadata object
 *
 * @example
 * ```tsx
 * // In app/[locale]/blog/[slug]/page.tsx:
 * export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
 *   const { locale, slug } = await params;
 *   const { isEnabled } = await draftMode();
 *   return buildContentPageMetadata("blogPost", slug, locale, isEnabled);
 * }
 *
 * // With custom title field:
 * export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
 *   const { locale, slug } = await params;
 *   const { isEnabled } = await draftMode();
 *   return buildContentPageMetadata("location", slug, locale, isEnabled, {
 *     titleField: "locationName",
 *   });
 * }
 * ```
 */
export async function buildContentPageMetadata(
  contentType: string,
  slug: string,
  locale: string,
  preview: boolean,
  options: ContentPageMetadataOptions = {},
  timeline?: string
): Promise<Metadata> {
  const { titleField = "title", settingsName = DEFAULT_SETTINGS_NAME } = options;

  const [data, settings] = await Promise.all([
    getContentBySlug(contentType, slug, locale, preview, timeline),
    getSettingsByName(settingsName, locale, preview, timeline),
  ]);

  if (!data) {
    return {};
  }

  const entryTitle = resolveEntryTitle(contentType, data.fields, titleField);

  return buildMetadataFromEntry(data, settings, entryTitle);
}

/**
 * Builds metadata for a catch-all page resolved by path (uniquePage or contentHub).
 *
 * @param pathSegments - URL path segments (e.g. `["products", "featured"]` or `["home"]`)
 * @param locale - The locale code
 * @param preview - Whether to use preview/draft mode
 * @param options - Optional configuration for settings name
 * @param timeline - Optional Contentful Timeline preview token for a scheduled Release
 * @returns A Next.js Metadata object, or `{}` when no page matches the path
 *
 * @example
 * ```tsx
 * // In app/[locale]/[[...slug]]/page.tsx:
 * export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
 *   const { locale, slug } = await params;
 *   const pathSegments = slug?.length ? slug : ["home"];
 *   const { isEnabled } = await draftMode();
 *   return buildPageByPathMetadata(pathSegments, locale, isEnabled);
 * }
 * ```
 */
export async function buildPageByPathMetadata(
  pathSegments: string[],
  locale: string,
  preview: boolean,
  options: Pick<ContentPageMetadataOptions, "settingsName"> = {},
  timeline?: string
): Promise<Metadata> {
  const { settingsName = DEFAULT_SETTINGS_NAME } = options;

  const [result, settings] = await Promise.all([
    getPageByPath(pathSegments, locale, preview, timeline),
    getSettingsByName(settingsName, locale, preview, timeline),
  ]);

  const entryTitle = result
    ? resolveEntryTitle(result.contentType, result.entry.fields, "title")
    : undefined;

  return buildMetadataFromEntry(result?.entry, settings, entryTitle);
}
