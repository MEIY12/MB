/**
 * Sitemap Configuration
 *
 * Generates a dynamic sitemap.xml for all published content from Contentful.
 * Includes uniquePages, contentHubs, and all dynamic content types across all locales.
 *
 * Respects SEO settings with cascade logic:
 * - Entry-specific SEO takes priority
 * - Falls back to default SEO from global settings
 * - Excludes pages where robotsNoIndex is true
 */
import type { MetadataRoute } from "next";

import {
  DEFAULT_SETTINGS_NAME,
  getSettingsByName,
  getSitemapEntriesForContentType,
  getSitemapPageEntries,
} from "@/lib/contentful";
import type { SitemapSeoData } from "@/lib/contentful";
import { CONTENT_TYPES } from "@/lib/contentful";
import type { TypeGlobalSettings, TypeSeo } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type ChangeFrequency = "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";

type SitemapUrlEntry = {
  url: string;
  lastModified?: Date;
  changeFrequency?: ChangeFrequency;
  priority?: number;
};

/** Resolved global settings with default SEO */
type ResolvedSettings = TypeGlobalSettings<undefined, string> & {
  fields: {
    domain?: string;
    defaultSeoMetadata?: TypeSeo<undefined, string>;
  };
};

// =============================================================================
// Configuration
// =============================================================================

/**
 * Sitemap configuration for each content type.
 * Defines changeFrequency and priority for SEO optimization.
 */
const SITEMAP_CONFIG: Record<string, { changeFrequency: ChangeFrequency; priority: number }> = {
  // Pages (highest priority)
  uniquePage: { changeFrequency: "monthly", priority: 0.8 },
  contentHub: { changeFrequency: "monthly", priority: 0.8 },

  // Dynamic content types
  blogPost: { changeFrequency: "weekly", priority: 0.6 },
  caseStudy: { changeFrequency: "monthly", priority: 0.6 },
  event: { changeFrequency: "weekly", priority: 0.6 },
  location: { changeFrequency: "monthly", priority: 0.6 },
  person: { changeFrequency: "yearly", priority: 0.4 },
  supportArticle: { changeFrequency: "monthly", priority: 0.6 },
};

/** Content types to include in the sitemap (excluding pages which are handled separately). */
const DYNAMIC_CONTENT_TYPES = [
  "blogPost",
  "caseStudy",
  "event",
  "location",
  "person",
  "supportArticle",
] as const;

// =============================================================================
// Helpers
// =============================================================================

/**
 * Determines if an entry should be included in the sitemap based on SEO settings.
 *
 * Uses cascade logic: entry SEO -> default SEO.
 * Excludes if robotsNoIndex is true.
 *
 * @param entrySeo - SEO data from the specific entry
 * @param defaultSeo - Default SEO data from global settings
 * @returns true if entry should be included in sitemap
 */
function shouldIncludeInSitemap(
  entrySeo: SitemapSeoData,
  defaultSeo: { robotsNoIndex?: boolean } | null
): boolean {
  // Get robotsNoIndex with cascade: entry -> default -> false
  const noIndex = entrySeo?.robotsNoIndex ?? defaultSeo?.robotsNoIndex ?? false;

  // Include if noIndex is false, exclude if true
  return !noIndex;
}

// =============================================================================
// Sitemap Generation
// =============================================================================

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 1. Fetch global settings to get the domain and default SEO
  const settings = (await getSettingsByName(DEFAULT_SETTINGS_NAME)) as ResolvedSettings | null;

  const rawDomain = settings?.fields?.domain;

  // If no domain is configured, return empty sitemap
  if (!rawDomain) {
    console.warn("Sitemap: No domain configured in global settings");
    return [];
  }

  // Normalize domain: remove trailing slash to prevent double slashes in URLs
  const domain = rawDomain.replace(/\/+$/, "");

  // Extract default SEO settings for cascade logic
  const defaultSeoFields = settings?.fields?.defaultSeoMetadata?.fields;
  const defaultSeo = defaultSeoFields ? { robotsNoIndex: defaultSeoFields.robotsNoIndex } : null;

  // 2. Fetch all content with SEO data in parallel
  const [pages, ...dynamicContentResults] = await Promise.all([
    getSitemapPageEntries(),
    ...DYNAMIC_CONTENT_TYPES.map((contentType) => getSitemapEntriesForContentType(contentType)),
  ]);

  const entries: SitemapUrlEntry[] = [];
  const now = new Date();

  // 3. Add page entries (uniquePage and contentHub) with SEO filtering
  for (const { locale, path, seoMetadata } of pages) {
    // Apply SEO cascade and filter
    if (!shouldIncludeInSitemap(seoMetadata, defaultSeo)) {
      continue;
    }

    const isHome = path === "home";
    const url = isHome ? `${domain}/${locale}` : `${domain}/${locale}/${path}`;

    entries.push({
      url,
      lastModified: now,
      changeFrequency: SITEMAP_CONFIG.uniquePage.changeFrequency,
      // Home page gets highest priority
      priority: isHome ? 1.0 : SITEMAP_CONFIG.uniquePage.priority,
    });
  }

  // 4. Add dynamic content entries with SEO filtering
  DYNAMIC_CONTENT_TYPES.forEach((contentType, index) => {
    const contentEntries = dynamicContentResults[index];
    const prefix = CONTENT_TYPES[contentType]?.prefix || "";
    const config = SITEMAP_CONFIG[contentType];

    for (const { locale, slug, seoMetadata } of contentEntries) {
      // Apply SEO cascade and filter
      if (!slug || !shouldIncludeInSitemap(seoMetadata, defaultSeo)) {
        continue;
      }

      entries.push({
        url: `${domain}/${locale}${prefix}/${slug}`,
        lastModified: now,
        changeFrequency: config.changeFrequency,
        priority: config.priority,
      });
    }
  });

  return entries;
}
