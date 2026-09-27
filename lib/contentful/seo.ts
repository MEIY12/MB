/**
 * SEO Metadata Utilities
 *
 * Functions for building Next.js Metadata objects from Contentful SEO entries.
 * Supports entry-specific SEO with fallback to global default SEO.
 */
import type { Metadata } from "next";

import type { TypeSeo } from "@/types/contentful";

import { cleanEncodedText, extractAssetData } from "./utils";

// =============================================================================
// Types
// =============================================================================

/** Resolved SEO entry with all fields expanded */
type ResolvedSeo = TypeSeo<undefined, string>;

/** Maps Contentful ogType values to Next.js OpenGraph types */
type OpenGraphType = "website" | "article" | "profile" | "video.other" | "music.song";

// =============================================================================
// Configuration
// =============================================================================

/** Map Contentful ogType to Next.js OpenGraph type */
const OG_TYPE_MAP: Record<string, OpenGraphType> = {
  Website: "website",
  Article: "article",
  Profile: "profile",
  Video: "video.other",
  Music: "music.song",
  Product: "website", // No direct mapping, fallback to website
};

/** Optimal dimensions for OG/Twitter images */
const OG_IMAGE_WIDTH = 1200;
const OG_IMAGE_HEIGHT = 630;

// =============================================================================
// Utility Functions
// =============================================================================

/** Whether an SEO field value should be used (empty strings/arrays fall through to defaults). */
function isPresentSeoValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/** Gets a field from entry SEO, falling back to default SEO when entry value is missing or empty. */
function getSeoField<K extends keyof ResolvedSeo["fields"]>(
  entrySeo: ResolvedSeo | null | undefined,
  defaultSeo: ResolvedSeo | null | undefined,
  field: K
): ResolvedSeo["fields"][K] | undefined {
  const entryValue = entrySeo?.fields?.[field];
  if (isPresentSeoValue(entryValue)) {
    return entryValue;
  }
  const defaultValue = defaultSeo?.fields?.[field];
  if (isPresentSeoValue(defaultValue)) {
    return defaultValue;
  }
  return undefined;
}

/**
 * Builds an optimized Contentful image URL for OG/Twitter cards.
 * Uses the Contentful Image API to resize and crop to optimal dimensions.
 */
function buildOgImageUrl(baseUrl: string): string {
  const url = new URL(baseUrl);
  url.searchParams.set("w", String(OG_IMAGE_WIDTH));
  url.searchParams.set("h", String(OG_IMAGE_HEIGHT));
  url.searchParams.set("fit", "fill");
  url.searchParams.set("f", "center");
  url.searchParams.set("fm", "jpg");
  url.searchParams.set("q", "85");
  return url.toString();
}

/** OG image data structure */
type OgImage = { url: string; alt: string; width: number; height: number };

/**
 * Extracts and optimizes OG image from SEO asset.
 * When altText is provided (SEO ogImageAltText), it takes priority over asset fields.
 */
function buildOgImage(ogImage: unknown, altText?: string): OgImage | null {
  const cleanedAltText = cleanEncodedText(altText);
  const imageData = extractAssetData(ogImage, cleanedAltText ?? "");
  if (!imageData) return null;

  return {
    url: buildOgImageUrl(imageData.url),
    alt: cleanedAltText ?? imageData.alt,
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
  };
}

/** Options for building metadata */
export interface BuildMetadataOptions {
  /** SEO metadata from the specific content entry */
  entrySeo?: ResolvedSeo | null;
  /** Default SEO metadata from global settings */
  defaultSeo?: ResolvedSeo | null;
  /** The entry's title field (used as page title) */
  entryTitle?: string;
  /** Site name to append to the title (e.g., "Contentful Jumpstart" -> "Page Title | Contentful Jumpstart") */
  siteName?: string;
}

/**
 * Builds a Next.js Metadata object from Contentful SEO entries.
 *
 * Uses entry-specific SEO metadata when available, falling back to global
 * default SEO from settings.
 *
 * @example
 * ```ts
 * const metadata = buildMetadata({
 *   entrySeo: blogPost.fields.seoMetadata,
 *   defaultSeo: globalSettings.fields.defaultSeoMetadata,
 *   entryTitle: blogPost.fields.title,
 *   siteName: globalSettings.fields.siteName,
 * });
 * ```
 */
export function buildMetadata({
  entrySeo,
  defaultSeo,
  entryTitle,
  siteName,
}: BuildMetadataOptions = {}): Metadata {
  const cleanedEntryTitle = cleanEncodedText(entryTitle);
  const cleanedSiteName = cleanEncodedText(siteName);

  // Page title comes from the entry's title field, with site name suffix
  const title =
    cleanedEntryTitle && cleanedSiteName
      ? `${cleanedEntryTitle} | ${cleanedSiteName}`
      : cleanedEntryTitle;

  // OpenGraph title uses ogTitle from SEO if available, otherwise falls back to entry title
  const ogTitle = cleanEncodedText(getSeoField(entrySeo, defaultSeo, "ogTitle") ?? entryTitle);

  const description = cleanEncodedText(getSeoField(entrySeo, defaultSeo, "ogDescription"));
  const ogImage = getSeoField(entrySeo, defaultSeo, "ogImage");
  const ogImageAltText = cleanEncodedText(getSeoField(entrySeo, defaultSeo, "ogImageAltText"));
  const ogType = cleanEncodedText(getSeoField(entrySeo, defaultSeo, "ogType"));
  const keywords = getSeoField(entrySeo, defaultSeo, "siteSearchTerms")
    ?.map((keyword) => cleanEncodedText(keyword))
    .filter((keyword): keyword is string => Boolean(keyword));

  const noIndex = getSeoField(entrySeo, defaultSeo, "robotsNoIndex") ?? false;
  const noFollow = getSeoField(entrySeo, defaultSeo, "robotsNoFollow") ?? false;
  const noArchive = getSeoField(entrySeo, defaultSeo, "robotsNoArchive") ?? false;
  const unavailableAfter = getSeoField(entrySeo, defaultSeo, "robotsUnavailableAfter");

  // Build optimized OG image
  const ogImageData = ogImage ? buildOgImage(ogImage, ogImageAltText) : null;

  // Build robots configuration
  const robots: Metadata["robots"] = {
    index: !noIndex,
    follow: !noFollow,
    ...(noArchive && { noarchive: true }),
    ...(unavailableAfter && { unavailable_after: unavailableAfter }),
  };

  // Build and return metadata object
  return {
    ...(title && { title }),
    ...(description && { description }),
    ...(keywords && keywords.length > 0 && { keywords }),
    robots,
    openGraph: {
      ...(ogTitle && { title: ogTitle }),
      ...(description && { description }),
      ...(ogType && { type: OG_TYPE_MAP[ogType] ?? "website" }),
      ...(cleanedSiteName && { siteName: cleanedSiteName }),
      ...(ogImageData && { images: [ogImageData] }),
    },
    twitter: {
      card: ogImageData ? "summary_large_image" : "summary",
      ...(ogTitle && { title: ogTitle }),
      ...(description && { description }),
      ...(ogImageData && { images: [ogImageData.url] }),
    },
  };
}
