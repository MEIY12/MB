/**
 * Contentful Queries
 *
 * Functions for fetching content from Contentful.
 * Includes support for localization and preview mode.
 *
 * Uses React's cache() for dedup within a single page load, ensuring duplicate
 * calls within the same page load are automatically deduped.
 *
 * =============================================================================
 * TABLE OF CONTENTS
 * =============================================================================
 *
 * 1. TYPES
 *    - PageByPathResult
 *
 * 2. LOCALE FUNCTIONS
 *    - getLocales()              Fetch available locales from space
 *
 * 3. CORE CONTENT FETCHING
 *    - getContentBySlug()        Fetch single entry by slug
 *    - getEntriesBySlug()        Fetch multiple entries by slug
 *    - getContentById()          Fetch single entry by system ID
 *
 * 4. SETTINGS & MICROCOPY
 *    - getSettingsByName()       Fetch global settings by site name
 *    - getMicrocopy()            Fetch all microcopy entries
 *
 * 5. PATH RESOLUTION
 *    - getUniquePageByPath()     Resolve unique page from URL path segments
 *    - getPageByPath()           Resolve page (uniquePage or contentHub) from path
 *
 * 6. PAGINATION UTILITY
 *    - paginateContentful()              Auto-paginate any Contentful query
 *
 * 7. SITEMAP GENERATION
 *    - getSitemapEntriesForContentType()  Get entries with SEO data for sitemap filtering
 *    - getSitemapPageEntries()            Get uniquePage + contentHub entries for sitemap
 *    - getHumanSitemapEntries()           Get entries for human-readable sitemap
 *
 * 8. LISTING & PAGINATION
 *    - getListingContent()               Fetch paginated listing content
 *    - getRecentEntriesByContentType()   Fetch recent entries for related content
 *
 * 9. AUTHOR CONTENT
 *    - getBlogPostsByAuthor()            Fetch blog posts by author ID
 *
 * 10. OPTIMIZATION PREVIEW PANEL
 *    - getOptimizationPreviewEntries()   Fetch nt_audience/nt_experience entries for the preview panel
 *
 * =============================================================================
 * INCLUDE DEPTH GUIDE
 * =============================================================================
 *
 * Contentful `include` controls how many levels of linked entries are resolved
 * in a single response. Choose depth based on what the caller reads from fields:
 *
 * - **1** — Entry only, or shallow refs (e.g. settings, slug lists, microcopy)
 * - **2** — One hop into linked entries (e.g. seoMetadata, card thumbnails)
 * - **3** — Nested components within page body (e.g. getContentBySlug pages)
 * - **10** — Deep parent chains for uniquePage/contentHub path resolution
 *
 * When in doubt, trace which `fields.*` references the query reads and count hops.
 * Unresolved links are stripped by `.withoutUnresolvableLinks` on the client.
 *
 * =============================================================================
 */
// @TODO: Fix import to @contentful/live-preview when bug is fixed.
import { splitEncoding } from "@contentful/content-source-maps";
import type { EntryCollection, EntrySkeletonType } from "contentful";
import { cache } from "react";

import { getClient } from "./client";
import { CONTENT_TYPES, DEFAULT_LOCALE, DYNAMIC_CONTENT_TYPE_MAP } from "./config";
import { handleQueryError } from "./query-errors";
import type { ContentfulEntry } from "./types";
import { buildPathFromParentChain, verifyParentChain } from "./utils";

/**
 * Casts a dynamic order string to the narrow tuple type Contentful's SDK expects.
 *
 * The SDK's `order` param is typed as a narrow literal tuple (e.g. `["-sys.createdAt"]`),
 * but the API accepts any valid field path. This helper centralises the cast so callers
 * don't repeat `as unknown as ["-sys.createdAt"]` throughout the codebase.
 *
 * @example
 * ```ts
 * order: asOrderParam("-fields.publishDate")
 * order: asOrderParam(orderBy)
 * ```
 */
function asOrderParam(field: string): ["-sys.createdAt"] {
  return [field] as unknown as ["-sys.createdAt"];
}

/** Content types with a standard `title` field for the human sitemap (derived from config). */
const HUMAN_SITEMAP_TITLE_CONTENT_TYPES = Object.keys(CONTENT_TYPES).filter(
  (id) =>
    id !== "uniquePage" &&
    id !== "contentHub" &&
    id !== "component" &&
    id !== "location" &&
    id !== "person"
);

// =============================================================================
// Types
// =============================================================================

/** Result from getPageByPath with content type identifier. */
export type PageByPathResult = {
  entry: ContentfulEntry;
  contentType: "uniquePage" | "contentHub";
} | null;

/**
 * Converts a Contentful dynamic content display name to a content type ID.
 *
 * Uses Contentful's splitEncoding utility to strip live preview encoding
 * characters that may be embedded in field values.
 *
 * @param displayName - The emoji-prefixed display name from Contentful (e.g., "📄 Blog Post")
 * @returns The content type ID (e.g., "blogPost"), or undefined if not recognized
 *
 * @example
 * ```ts
 * toContentTypeId("📄 Blog Post");
 * // => "blogPost"
 * ```
 */
export function toContentTypeId(displayName: string | undefined): string | undefined {
  if (!displayName) {
    return undefined;
  }
  const { cleaned } = splitEncoding(displayName);
  return DYNAMIC_CONTENT_TYPE_MAP[cleaned];
}

/**
 * Finds the Contentful display name for a given content type ID.
 *
 * @param contentTypeId - The content type ID (e.g., "blogPost")
 * @returns The Contentful display name (e.g., "📄 Blog Post"), or undefined if not found
 */
export function getDisplayNameForContentType(contentTypeId: string): string | undefined {
  return Object.entries(DYNAMIC_CONTENT_TYPE_MAP).find(([, id]) => id === contentTypeId)?.[0];
}

// =============================================================================
// Locale Functions
// =============================================================================

/**
 * Fetches available locales from the Contentful space.
 *
 * Wrapped in React's cache() for dedup within a single page load since this
 * is called by multiple *AllLocales functions during a single request.
 *
 * On failure, returns `[DEFAULT_LOCALE]` so middleware locale redirects keep
 * working; content queries will fail separately when entries are fetched.
 *
 * @returns Array of locale codes (e.g., ["en-US", "es-ES"])
 *
 * @example
 * ```ts
 * const locales = await getLocales();
 * // Returns: ["en-US", "es-ES", "fr-FR"]
 * ```
 */
export const getLocales = cache(async (): Promise<string[]> => {
  try {
    const client = getClient();
    const response = await client.getLocales();
    return response.items.map((locale) => locale.code);
  } catch (error) {
    console.error("Error fetching available locales:", error);
    return [DEFAULT_LOCALE];
  }
});

// =============================================================================
// Core Content Fetching
// =============================================================================

/**
 * Fetches a single Contentful entry by its slug field.
 *
 * Wrapped in React's cache() for dedup within a single page load. This allows
 * the same content to be fetched in both layout.tsx and page.tsx without
 * making duplicate API calls — the second call reuses the first's result.
 *
 * @param contentType - The Contentful content type ID
 * @param slug - The slug field value to match
 * @param locale - Locale code (defaults to en-US)
 * @param preview - Whether to use preview API for draft content
 * @param timeline - Optional Contentful Timeline preview token for a scheduled Release
 * @returns The matching entry or null if not found
 *
 * @example
 * ```ts
 * const page = await getContentBySlug("uniquePage", "about-us", "en-US");
 * ```
 */
export const getContentBySlug = cache(
  async (
    contentType: string,
    slug: string,
    locale: string = DEFAULT_LOCALE,
    preview: boolean = false,
    timeline?: string
  ): Promise<ContentfulEntry | null> => {
    try {
      const client = getClient(preview, timeline);

      const entries = await client.getEntries({
        content_type: contentType,
        "fields.slug": slug,
        locale,
        limit: 1,
        include: 10,
      });

      const [content] = entries.items;
      return (content as ContentfulEntry) ?? null;
    } catch (error) {
      return handleQueryError(error, preview, `fetch ${contentType} by slug "${slug}"`, null);
    }
  }
);

/**
 * Fetches multiple Contentful entries by slug field.
 *
 * Use this when multiple entries may share the same slug (e.g., unique pages
 * with different parent chains). Returns all matching entries.
 *
 * Wrapped in React's cache() for dedup within a single page load.
 *
 * @param contentType - The Contentful content type ID
 * @param slug - The slug field value to match
 * @param locale - Locale code (defaults to en-US)
 * @param preview - Whether to use preview API for draft content
 * @param limit - Maximum entries to return (defaults to 100)
 * @param timeline - Optional Contentful Timeline preview token for a scheduled Release
 * @returns Array of matching entries
 *
 * @example
 * ```ts
 * // Get all entries with slug "featured" (may have different parents)
 * const pages = await getEntriesBySlug("uniquePage", "featured", "en-US");
 * ```
 */
export const getEntriesBySlug = cache(
  async (
    contentType: string,
    slug: string,
    locale: string = DEFAULT_LOCALE,
    preview: boolean = false,
    limit: number = 100,
    timeline?: string
  ): Promise<ContentfulEntry[]> => {
    try {
      const client = getClient(preview, timeline);

      const entries = await client.getEntries({
        content_type: contentType,
        "fields.slug": slug,
        locale,
        limit,
        include: 10,
      });

      return entries.items as ContentfulEntry[];
    } catch (error) {
      return handleQueryError(error, preview, `fetch ${contentType} entries by slug "${slug}"`, []);
    }
  }
);

/**
 * Fetches a Contentful entry by its system ID.
 *
 * Wrapped in React's cache() for dedup within a single page load.
 *
 * @param id - The Contentful system ID (sys.id)
 * @param locale - Locale code (defaults to en-US)
 * @param preview - Whether to use preview API for draft content
 * @param timeline - Optional Contentful Timeline preview token for a scheduled Release
 * @returns The matching entry or null if not found
 *
 * @example
 * ```ts
 * const entry = await getContentById("abc123", "en-US");
 * ```
 */
export const getContentById = cache(
  async (
    id: string,
    locale: string = DEFAULT_LOCALE,
    preview: boolean = false,
    timeline?: string
  ): Promise<ContentfulEntry | null> => {
    try {
      const client = getClient(preview, timeline);

      const entries = await client.getEntries({
        "sys.id": id,
        locale,
        limit: 1,
        include: 10,
      });

      const [content] = entries.items;
      return (content as ContentfulEntry) ?? null;
    } catch (error) {
      return handleQueryError(error, preview, `fetch content by ID "${id}"`, null);
    }
  }
);

// =============================================================================
// Settings & Microcopy
// =============================================================================

/**
 * Fetches a global settings entry by its site name field.
 *
 * Wrapped in React's cache() for dedup within a single page load. This allows
 * settings to be fetched in both layout.tsx and page.tsx without making
 * duplicate API calls — the second call reuses the first's result.
 *
 * @param siteName - The site name to match
 * @param locale - Locale code (defaults to en-US)
 * @param preview - Whether to use preview API for draft content
 * @param timeline - Optional Contentful Timeline preview token for a scheduled Release
 * @returns The matching settings entry or null if not found
 *
 * @example
 * ```ts
 * const settings = await getSettingsByName("Contentful Jumpstart", "en-US");
 * ```
 */
export const getSettingsByName = cache(
  async (
    siteName: string,
    locale: string = DEFAULT_LOCALE,
    preview: boolean = false,
    timeline?: string
  ): Promise<ContentfulEntry | null> => {
    try {
      const client = getClient(preview, timeline);

      const entries = await client.getEntries({
        content_type: "globalSettings",
        "fields.siteName": siteName,
        locale,
        limit: 1,
        include: 10,
      });

      const [content] = entries.items;
      return (content as ContentfulEntry) ?? null;
    } catch (error) {
      return handleQueryError(error, preview, `fetch settings for site "${siteName}"`, null);
    }
  }
);

/**
 * Fetches all microcopy entries for a locale.
 *
 * Wrapped in React's cache() for dedup within a single page load.
 *
 * @param locale - Locale code (defaults to en-US)
 * @param preview - Whether to use preview API for draft content
 * @param timeline - Optional Contentful Timeline preview token for a scheduled Release
 * @returns Array of microcopy entries
 *
 * @example
 * ```ts
 * const microcopy = await getMicrocopy("en-US");
 * ```
 */
export const getMicrocopy = cache(
  async (
    locale: string = DEFAULT_LOCALE,
    preview: boolean = false,
    timeline?: string
  ): Promise<ContentfulEntry[]> => {
    try {
      const client = getClient(preview, timeline);

      const entries = await client.getEntries({
        content_type: "microcopy",
        locale,
      });

      return entries.items as ContentfulEntry[];
    } catch (error) {
      return handleQueryError(error, preview, `fetch microcopy for locale "${locale}"`, []);
    }
  }
);

// =============================================================================
// Path Resolution
// =============================================================================

/**
 * Fetches a unique page by matching the full path using parent chain traversal.
 *
 * Queries entries by the final slug segment, then verifies the parent chain
 * matches the expected path. This handles cases where multiple entries share
 * the same final slug but have different parents.
 *
 * Wrapped in React's cache() for dedup within a single page load.
 *
 * @param pathSegments - Array of URL path segments (e.g., ["products", "featured"])
 * @param locale - Locale code (defaults to en-US)
 * @param preview - Whether to use preview API for draft content
 * @param timeline - Optional Contentful Timeline preview token for a scheduled Release
 * @returns The matching entry or null if not found
 *
 * @example
 * ```ts
 * // URL: /folder-1/folder-2/page
 * const page = await getUniquePageByPath(["folder-1", "folder-2", "page"], "en-US");
 *
 * // URL: / (home page)
 * const home = await getUniquePageByPath(["home"], "en-US");
 * ```
 */
export const getUniquePageByPath = cache(
  async (
    pathSegments: string[],
    locale: string = DEFAULT_LOCALE,
    preview: boolean = false,
    timeline?: string
  ): Promise<ContentfulEntry | null> => {
    try {
      if (pathSegments.length === 0) {
        return null;
      }

      // Query by the final slug segment, getting all matches
      const finalSlug = pathSegments[pathSegments.length - 1];
      const entries = await getEntriesBySlug(
        "uniquePage",
        finalSlug,
        locale,
        preview,
        100,
        timeline
      );

      if (entries.length === 0) {
        return null;
      }

      // Find the entry whose parent chain matches the expected path
      for (const entry of entries) {
        if (verifyParentChain(entry, pathSegments)) {
          return entry;
        }
      }

      return null;
    } catch (error) {
      return handleQueryError(
        error,
        preview,
        `fetch unique page by path "${pathSegments.join("/")}"`,
        null
      );
    }
  }
);

/**
 * Fetches a page by matching the full path, checking both uniquePage and contentHub.
 *
 * Queries both content types in parallel, then verifies parent chains.
 * If both exist for the same path, uniquePage takes priority.
 *
 * Wrapped in React's cache() for dedup within a single page load.
 *
 * @param pathSegments - Array of URL path segments (e.g., ["products", "featured"])
 * @param locale - Locale code (defaults to en-US)
 * @param preview - Whether to use preview API for draft content
 * @param timeline - Optional Contentful Timeline preview token for a scheduled Release
 * @returns Object with entry and contentType, or null if not found
 *
 * @example
 * ```ts
 * // URL: /products/featured
 * const result = await getPageByPath(["products", "featured"], "en-US");
 * if (result) {
 *   console.log(result.contentType); // "uniquePage" or "contentHub"
 *   console.log(result.entry);       // The Contentful entry
 * }
 * ```
 */
export const getPageByPath = cache(
  async (
    pathSegments: string[],
    locale: string = DEFAULT_LOCALE,
    preview: boolean = false,
    timeline?: string
  ): Promise<PageByPathResult> => {
    try {
      if (pathSegments.length === 0) {
        return null;
      }

      // Query by the final slug segment, getting all matches for both content types
      const finalSlug = pathSegments[pathSegments.length - 1];

      const [uniquePageEntries, contentHubEntries] = await Promise.all([
        getEntriesBySlug("uniquePage", finalSlug, locale, preview, 100, timeline),
        getEntriesBySlug("contentHub", finalSlug, locale, preview, 100, timeline),
      ]);

      // Find matching entries by parent chain verification
      // uniquePage takes priority if both exist
      const uniquePage = uniquePageEntries.find((e) => verifyParentChain(e, pathSegments));
      if (uniquePage) {
        return { entry: uniquePage, contentType: "uniquePage" };
      }

      const contentHub = contentHubEntries.find((e) => verifyParentChain(e, pathSegments));
      if (contentHub) {
        return { entry: contentHub, contentType: "contentHub" };
      }

      return null;
    } catch (error) {
      return handleQueryError(
        error,
        preview,
        `fetch page by path "${pathSegments.join("/")}"`,
        null
      );
    }
  }
);

// =============================================================================
// Pagination Utility
// =============================================================================

/** Contentful's maximum limit per API request. */
const CONTENTFUL_MAX_LIMIT = 1000;

/**
 * Generic pagination helper for Contentful queries.
 *
 * Automatically fetches all pages of results by calling the provided fetcher
 * function until fewer than CONTENTFUL_MAX_LIMIT items are returned.
 *
 * This utility extracts the common pagination loop pattern used throughout
 * this file, reducing code duplication and ensuring consistent behavior.
 *
 * @param fetcher - Async function that accepts (limit, skip) and returns an array of items
 * @returns Promise resolving to all items across all pages
 *
 * @example
 * ```ts
 * // Fetch all entries of a type directly against the SDK client
 * const allEntries = await paginateContentful(async (limit, skip) => {
 *   const response = await client.getEntries({
 *     content_type: "blogPost",
 *     locale,
 *     limit,
 *     skip,
 *     select: ["fields.slug", "fields.title"],
 *   });
 *   // Return the batch — paginateContentful accumulates batches across pages
 *   return response.items;
 * });
 * ```
 */
export async function paginateContentful<T>(
  fetcher: (limit: number, skip: number) => Promise<T[]>
): Promise<T[]> {
  const results: T[] = [];
  let skip = 0;
  let hasMore = true;

  while (hasMore) {
    const batch = await fetcher(CONTENTFUL_MAX_LIMIT, skip);
    results.push(...batch);

    // If we got fewer items than the limit, we've fetched everything
    hasMore = batch.length === CONTENTFUL_MAX_LIMIT;
    skip += CONTENTFUL_MAX_LIMIT;
  }

  return results;
}

/** SEO fields relevant for sitemap filtering */
export type SitemapSeoData = {
  robotsNoIndex?: boolean;
  sitemap?: boolean;
} | null;

/**
 * Entry data for sitemap generation with SEO metadata.
 *
 * - `slug`  — set for dynamic content types (blogPost, event, etc.) routed as `/{prefix}/{slug}`
 * - `path`  — set for path-routed types (uniquePage, contentHub) where the full URL path is
 *             built from a parent chain rather than a simple prefix + slug pattern
 *
 * In sitemap.ts, `slug` is used for dynamic entries and `path` is used for page entries.
 */
export type SitemapEntry = {
  locale: string;
  slug?: string;
  path?: string;
  seoMetadata: SitemapSeoData;
};

/**
 * Fetches entries for a content type with SEO metadata for sitemap filtering.
 *
 * Returns entries with their slug and seoMetadata fields, allowing the sitemap
 * to filter based on robotsNoIndex and sitemap boolean fields.
 *
 * Automatically paginates to fetch all entries beyond Contentful's 1000 limit.
 *
 * @param contentType - The Contentful content type ID
 * @param preview - Whether to use preview API for draft content
 * @returns Array of entries with locale, slug, and SEO data
 *
 * @example
 * ```ts
 * const entries = await getSitemapEntriesForContentType("blogPost");
 * // Filter entries where robotsNoIndex is not true
 * const indexableEntries = entries.filter(e => !e.seoMetadata?.robotsNoIndex);
 * ```
 */
export const getSitemapEntriesForContentType = cache(
  async (contentType: string, preview: boolean = false): Promise<SitemapEntry[]> => {
    try {
      const client = getClient(preview);
      const locales = await getLocales();
      const results: SitemapEntry[] = [];

      for (const locale of locales) {
        const localeEntries = await paginateContentful(async (limit, skip) => {
          const entries = await client.getEntries({
            content_type: contentType,
            locale,
            include: 2, // Include linked seoMetadata entry
            limit,
            skip,
            select: ["fields.slug", "fields.seoMetadata"],
          });

          const batch: SitemapEntry[] = [];

          for (const entry of entries.items) {
            const fields = entry.fields as {
              slug?: string;
              seoMetadata?: {
                fields?: {
                  robotsNoIndex?: boolean;
                  sitemap?: boolean;
                };
              };
            };

            if (fields.slug) {
              batch.push({
                locale,
                slug: fields.slug,
                seoMetadata: fields.seoMetadata?.fields
                  ? {
                      robotsNoIndex: fields.seoMetadata.fields.robotsNoIndex,
                      sitemap: fields.seoMetadata.fields.sitemap,
                    }
                  : null,
              });
            }
          }

          return batch;
        });

        results.push(...localeEntries);
      }

      return results;
    } catch (error) {
      return handleQueryError(error, preview, `fetch sitemap entries for "${contentType}"`, []);
    }
  }
);

/**
 * Fetches all page paths (uniquePage and contentHub) with SEO metadata for sitemap filtering.
 *
 * Returns paths with their SEO data, allowing the sitemap to filter based on
 * robotsNoIndex and sitemap boolean fields with proper cascade logic.
 *
 * @param preview - Whether to use preview API for draft content
 * @returns Array of page entries with locale, path, and SEO data
 */
export const getSitemapPageEntries = cache(
  async (preview: boolean = false): Promise<SitemapEntry[]> => {
    try {
      const client = getClient(preview);
      const locales = await getLocales();
      const results: SitemapEntry[] = [];

      for (const contentType of ["uniquePage", "contentHub"]) {
        for (const locale of locales) {
          const localeEntries = await paginateContentful(async (limit, skip) => {
            const entries = await client.getEntries({
              content_type: contentType,
              locale,
              include: 10, // Need deeper include for parent chain + seoMetadata
              limit,
              skip,
              select: ["fields.slug", "fields.parent", "fields.seoMetadata"],
            });

            const batch: SitemapEntry[] = [];

            for (const entry of entries.items) {
              const path = buildPathFromParentChain(entry as ContentfulEntry);
              const fields = entry.fields as {
                seoMetadata?: {
                  fields?: {
                    robotsNoIndex?: boolean;
                    sitemap?: boolean;
                  };
                };
              };

              batch.push({
                locale,
                path,
                seoMetadata: fields.seoMetadata?.fields
                  ? {
                      robotsNoIndex: fields.seoMetadata.fields.robotsNoIndex,
                      sitemap: fields.seoMetadata.fields.sitemap,
                    }
                  : null,
              });
            }

            return batch;
          });

          results.push(...localeEntries);
        }
      }

      // Deduplicate: uniquePage takes priority over contentHub for same path
      const pathMap = new Map<string, SitemapEntry>();
      for (const entry of results) {
        const key = `${entry.locale}:${entry.path}`;
        // First occurrence wins (uniquePage is processed first)
        if (!pathMap.has(key)) {
          pathMap.set(key, entry);
        }
      }

      return Array.from(pathMap.values());
    } catch (error) {
      return handleQueryError(error, preview, "fetch sitemap page entries", []);
    }
  }
);

// =============================================================================
// Listing & Pagination
// =============================================================================

/**
 * Fetches listing content for multiple content types with pagination.
 *
 * Resolves the configured content types (e.g., "📄 Blog Post") to actual
 * content type IDs and fetches entries using a single query with
 * `sys.contentType.sys.id[in]` filter. This returns all content types
 * intermixed and sorted together.
 *
 * Used by contentHub pages and other listing-style components.
 *
 * @param options - Configuration object
 * @param options.dynamicContent - Array of content type display names from Contentful
 * @param options.displayOrder - Sort order ("Newest first" or "Oldest first")
 * @param options.locale - Locale code (defaults to en-US)
 * @param options.preview - Whether to use preview API for draft content
 * @param options.limit - Maximum entries per page (defaults to 12)
 * @param options.skip - Number of entries to skip for pagination
 * @returns Object with entries array and total count
 *
 * @example
 * ```ts
 * // Basic listing — mix of content types, sorted newest first
 * const { entries, total } = await getListingContent({
 *   dynamicContent: ["📄 Blog Post", "📄 Case Study"],
 *   displayOrder: "Newest first",
 *   locale: "en-US",
 * });
 *
 * // Sort blog posts by their publish date field instead of sys.updatedAt.
 * // orderByField only applies when dynamicContent has a single content type.
 * const { entries } = await getListingContent({
 *   dynamicContent: ["📄 Blog Post"],
 *   displayOrder: "Newest first",
 *   orderByField: "fields.publishDate",
 *   locale: "en-US",
 * });
 *
 * // Second page (skip = page * limit)
 * const { entries: page2 } = await getListingContent({
 *   dynamicContent: ["📄 Blog Post"],
 *   displayOrder: "Newest first",
 *   locale: "en-US",
 *   limit: 12,
 *   skip: 12,
 * });
 * ```
 */
export const getListingContent = cache(
  async ({
    dynamicContent,
    displayOrder,
    orderByField,
    locale = DEFAULT_LOCALE,
    preview = false,
    limit = 12,
    skip = 0,
  }: {
    dynamicContent: string[] | undefined;
    displayOrder: string | undefined;
    /** Optional custom field to sort by (e.g., "fields.publishDate" for blog posts) */
    orderByField?: string;
    locale?: string;
    preview?: boolean;
    limit?: number;
    skip?: number;
  }): Promise<{ entries: ContentfulEntry[]; total: number }> => {
    if (!dynamicContent || dynamicContent.length === 0) {
      return { entries: [], total: 0 };
    }

    // Convert display names to content type IDs (use splitEncoding to strip live preview encoding)
    const contentTypeIds = dynamicContent
      .map((name) => {
        const { cleaned } = splitEncoding(name);
        return DYNAMIC_CONTENT_TYPE_MAP[cleaned];
      })
      .filter((id): id is string => id !== undefined);

    if (contentTypeIds.length === 0) {
      return { entries: [], total: 0 };
    }

    try {
      const client = getClient(preview);

      // Use custom order field if provided, otherwise fall back to sys.updatedAt
      const baseField = orderByField ?? "sys.updatedAt";
      const orderBy = displayOrder === "Oldest first" ? baseField : `-${baseField}`;

      // When sorting by a field (not sys.*), Contentful requires a single content_type parameter.
      // For single content type queries with field-based sorting, use content_type directly.
      // For multiple content types or sys-based sorting, use sys.contentType.sys.id[in].
      const useFieldSorting = orderByField?.startsWith("fields.") && contentTypeIds.length === 1;

      const response = await client.getEntries({
        locale,
        limit,
        skip,
        include: 3,
        order: asOrderParam(orderBy),
        // Use content_type for field-based sorting (required by Contentful API)
        // Use sys.contentType.sys.id[in] for multiple content types or sys-based sorting
        ...(useFieldSorting
          ? { content_type: contentTypeIds[0] }
          : ({ "sys.contentType.sys.id[in]": contentTypeIds } as Record<string, unknown>)),
      });

      return {
        entries: response.items as ContentfulEntry[],
        total: response.total,
      };
    } catch (error) {
      return handleQueryError(error, preview, "fetch listing content", {
        entries: [],
        total: 0,
      });
    }
  }
);

/**
 * Fetches the most recent entries for a content type, ordered by publish date.
 *
 * Useful for "related content" sections when no manual selection exists.
 *
 * By default, sorts by Contentful's system first published date. Use `orderBy`
 * to sort by a custom field (e.g., "-fields.publishDate" for blog posts).
 *
 * Wrapped in React's cache() for dedup within a single page load.
 *
 * @param options - Configuration object
 * @param options.contentType - The Contentful content type ID
 * @param options.limit - Maximum entries to return (defaults to 3)
 * @param options.locale - Locale code (defaults to en-US)
 * @param options.preview - Whether to use preview API for draft content
 * @param options.excludeSlug - Slug to exclude (e.g., current page)
 * @param options.orderBy - Sort order field (defaults to "-sys.firstPublishedAt")
 * @param options.filters - Additional query filters
 * @returns Array of recent entries
 *
 * @example
 * ```ts
 * // Default: sort by system publish date
 * const recentCaseStudies = await getRecentEntriesByContentType({
 *   contentType: "caseStudy",
 *   limit: 3,
 *   locale: "en-US",
 * });
 *
 * // Custom: sort by a field-level publish date
 * const recentBlogs = await getRecentEntriesByContentType({
 *   contentType: "blogPost",
 *   limit: 3,
 *   locale: "en-US",
 *   orderBy: "-fields.publishDate",
 * });
 * ```
 */
export const getRecentEntriesByContentType = cache(
  async ({
    contentType,
    limit = 3,
    locale = DEFAULT_LOCALE,
    preview = false,
    excludeSlug,
    orderBy = "-sys.firstPublishedAt",
    filters = {},
  }: {
    contentType: string;
    limit?: number;
    locale?: string;
    preview?: boolean;
    excludeSlug?: string;
    orderBy?: string;
    filters?: Record<string, string>;
  }): Promise<ContentfulEntry[]> => {
    try {
      const client = getClient(preview);

      const entries = await client.getEntries({
        content_type: contentType,
        locale,
        limit,
        include: 3,
        order: asOrderParam(orderBy),
        ...(excludeSlug && { "fields.slug[ne]": excludeSlug }),
        ...filters,
      });

      return entries.items as ContentfulEntry[];
    } catch (error) {
      return handleQueryError(error, preview, `fetch recent entries for "${contentType}"`, []);
    }
  }
);

// =============================================================================
// Author Content
// =============================================================================

/**
 * Fetches blog posts authored by a specific person, ordered by most recent publish date.
 *
 * Wrapped in React's cache() for dedup within a single page load.
 *
 * @param options - Configuration object
 * @param options.authorId - The Contentful system ID of the author (person entry)
 * @param options.limit - Maximum posts to return (defaults to 10)
 * @param options.locale - Locale code (defaults to en-US)
 * @param options.preview - Whether to use preview API for draft content
 * @returns Array of blog post entries
 *
 * @example
 * ```ts
 * const posts = await getBlogPostsByAuthor({
 *   authorId: "abc123",
 *   locale: "en-US",
 * });
 * ```
 */
export const getBlogPostsByAuthor = cache(
  async ({
    authorId,
    limit = 10,
    locale = DEFAULT_LOCALE,
    preview = false,
  }: {
    authorId: string;
    limit?: number;
    locale?: string;
    preview?: boolean;
  }): Promise<ContentfulEntry[]> => {
    try {
      const client = getClient(preview);

      const entries = await client.getEntries({
        content_type: "blogPost",
        "fields.author.sys.id": authorId,
        locale,
        limit,
        include: 1,
        order: ["-fields.publishDate"],
      });

      return entries.items as ContentfulEntry[];
    } catch (error) {
      return handleQueryError(error, preview, `fetch blog posts by author "${authorId}"`, []);
    }
  }
);

// =============================================================================
// Human-Readable Sitemap
// =============================================================================

/** Entry data for human-readable sitemap with title and hierarchy info */
export type HumanSitemapEntry = {
  /** Locale code */
  locale: string;
  /** Display title for the page */
  title: string;
  /** Full URL path (e.g., "about-us" or "blog/my-post") */
  path: string;
  /** Content type ID */
  contentType: string;
  /** Parent path for hierarchy (null if root level) */
  parentPath: string | null;
};

/**
 * Fetches all entries for the human-readable sitemap page.
 *
 * Returns entries where seoMetadata.sitemap is explicitly set to true,
 * with title and path information for display and linking.
 *
 * @param locale - Locale code (defaults to en-US)
 * @param preview - Whether to use preview API for draft content
 * @returns Array of entries with title, path, and hierarchy info
 *
 * @example
 * ```ts
 * const entries = await getHumanSitemapEntries("en-US");
 * // Returns entries organized for hierarchical display
 * ```
 */
export const getHumanSitemapEntries = cache(
  async (
    locale: string = DEFAULT_LOCALE,
    preview: boolean = false
  ): Promise<HumanSitemapEntry[]> => {
    try {
      const client = getClient(preview);
      const results: HumanSitemapEntry[] = [];

      // Fetch pages (uniquePage and contentHub) with parent chain
      for (const contentType of ["uniquePage", "contentHub"] as const) {
        const pageEntries = await paginateContentful(async (limit, skip) => {
          const entries = await client.getEntries({
            content_type: contentType,
            locale,
            include: 10, // Deep include for parent chain + seoMetadata
            limit,
            skip,
            select: ["fields.slug", "fields.title", "fields.parent", "fields.seoMetadata"],
          });

          const batch: HumanSitemapEntry[] = [];

          for (const entry of entries.items) {
            const fields = entry.fields as {
              slug?: string;
              title?: string;
              parent?: ContentfulEntry;
              seoMetadata?: {
                fields?: {
                  sitemap?: boolean;
                };
              };
            };

            if (fields.seoMetadata?.fields?.sitemap !== true) {
              continue;
            }

            if (fields.slug && fields.title) {
              const path = buildPathFromParentChain(entry as ContentfulEntry);
              let parentPath: string | null = null;
              if (fields.parent) {
                parentPath = buildPathFromParentChain(fields.parent as ContentfulEntry);
              }

              batch.push({
                locale,
                title: fields.title,
                path,
                contentType,
                parentPath,
              });
            }
          }

          return batch;
        });

        results.push(...pageEntries);
      }

      // Fetch dynamic content types with title field (blogPost, caseStudy, etc.)
      for (const contentType of HUMAN_SITEMAP_TITLE_CONTENT_TYPES) {
        const prefix = CONTENT_TYPES[contentType]?.prefix || "";

        const titleEntries = await paginateContentful(async (limit, skip) => {
          const entries = await client.getEntries({
            content_type: contentType,
            locale,
            include: 2, // Include seoMetadata
            limit,
            skip,
            select: ["fields.slug", "fields.title", "fields.seoMetadata"],
          });

          const batch: HumanSitemapEntry[] = [];

          for (const entry of entries.items) {
            const fields = entry.fields as {
              slug?: string;
              title?: string;
              seoMetadata?: {
                fields?: {
                  sitemap?: boolean;
                };
              };
            };

            if (fields.seoMetadata?.fields?.sitemap !== true) {
              continue;
            }

            if (fields.slug) {
              const path = `${prefix}/${fields.slug}`.replace(/^\//, "");

              batch.push({
                locale,
                title: fields.title || fields.slug,
                path,
                contentType,
                parentPath: null,
              });
            }
          }

          return batch;
        });

        results.push(...titleEntries);
      }

      // location and person use non-standard title fields — kept separate from HUMAN_SITEMAP_TITLE_CONTENT_TYPES
      // Fetch location entries separately (uses locationName instead of title)
      {
        const prefix = CONTENT_TYPES.location?.prefix || "";

        const locationEntries = await paginateContentful(async (limit, skip) => {
          const entries = await client.getEntries({
            content_type: "location",
            locale,
            include: 2, // Include seoMetadata
            limit,
            skip,
            select: ["fields.slug", "fields.locationName", "fields.seoMetadata"],
          });

          const batch: HumanSitemapEntry[] = [];

          for (const entry of entries.items) {
            const fields = entry.fields as {
              slug?: string;
              locationName?: string;
              seoMetadata?: {
                fields?: {
                  sitemap?: boolean;
                };
              };
            };

            if (fields.seoMetadata?.fields?.sitemap !== true) {
              continue;
            }

            if (fields.slug) {
              const path = `${prefix}/${fields.slug}`.replace(/^\//, "");

              batch.push({
                locale,
                title: fields.locationName || fields.slug,
                path,
                contentType: "location",
                parentPath: null,
              });
            }
          }

          return batch;
        });

        results.push(...locationEntries);
      }

      // Fetch person entries separately (uses firstName/lastName instead of title)
      {
        const prefix = CONTENT_TYPES.person?.prefix || "";

        const personEntries = await paginateContentful(async (limit, skip) => {
          const entries = await client.getEntries({
            content_type: "person",
            locale,
            include: 2, // Include seoMetadata
            limit,
            skip,
            select: ["fields.slug", "fields.firstName", "fields.lastName", "fields.seoMetadata"],
          });

          const batch: HumanSitemapEntry[] = [];

          for (const entry of entries.items) {
            const fields = entry.fields as {
              slug?: string;
              firstName?: string;
              lastName?: string;
              seoMetadata?: {
                fields?: {
                  sitemap?: boolean;
                };
              };
            };

            if (fields.seoMetadata?.fields?.sitemap !== true) {
              continue;
            }

            if (fields.slug && fields.firstName && fields.lastName) {
              const path = `${prefix}/${fields.slug}`.replace(/^\//, "");

              batch.push({
                locale,
                title: `${fields.firstName} ${fields.lastName}`,
                path,
                contentType: "person",
                parentPath: null,
              });
            }
          }

          return batch;
        });

        results.push(...personEntries);
      }

      return results;
    } catch (error) {
      return handleQueryError(
        error,
        preview,
        `fetch human sitemap entries for locale "${locale}"`,
        []
      );
    }
  }
);

// =============================================================================
// Optimization Preview Panel
// =============================================================================

/** `nt_audience` + `nt_experience` entry collections for the Optimization preview panel. */
export type OptimizationPreviewEntries = {
  audiences: EntryCollection<EntrySkeletonType>;
  experiences: EntryCollection<EntrySkeletonType>;
};

/**
 * Fetches `nt_audience` and `nt_experience` entries for the Contentful Optimization
 * SDK's preview panel (`components/optimization/preview-panel.tsx`).
 *
 * Returns the raw `EntryCollection` for each (not just `.items`) so the SDK's
 * `includes.Entry` can resolve linked variant entries for display names — see
 * `docs/patterns/optimization.md`. The SDK's response objects have `sys` fields
 * with a `null` prototype (not `Object.prototype`), which Next.js refuses to
 * pass from a Server Component to a Client Component ("Only plain objects can
 * be passed..."), so each collection is round-tripped through `JSON` to produce
 * genuinely plain objects before returning — safe here since Contentful field
 * values are already JSON-serializable (dates are plain ISO strings in this
 * SDK version, per its migration notes).
 *
 * @param preview - Whether to use preview API for draft content
 *
 * @example
 * ```ts
 * const { audiences, experiences } = await getOptimizationPreviewEntries(true);
 * ```
 */
export const getOptimizationPreviewEntries = cache(
  async (preview: boolean = false): Promise<OptimizationPreviewEntries> => {
    try {
      const client = getClient(preview);

      const [audiences, experiences] = await Promise.all([
        client.getEntries({ content_type: "nt_audience", limit: 1000 }),
        client.getEntries({ content_type: "nt_experience", include: 2, limit: 1000 }),
      ]);

      return {
        audiences: JSON.parse(JSON.stringify(audiences)),
        experiences: JSON.parse(JSON.stringify(experiences)),
      };
    } catch (error) {
      return handleQueryError(error, preview, "fetch optimization preview panel entries", {
        audiences: { items: [], limit: 1000, skip: 0, total: 0 },
        experiences: { items: [], limit: 1000, skip: 0, total: 0 },
      });
    }
  }
);
