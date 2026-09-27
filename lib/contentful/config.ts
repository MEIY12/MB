/**
 * Contentful Configuration
 *
 * Constants and configuration for the Contentful integration.
 */

// =============================================================================
// Locale Configuration
// =============================================================================

/** Default locale used when locale is not specified. */
export const DEFAULT_LOCALE = "en-US";

/** Internal name of the globalSettings entry used for site-wide configuration. */
export const DEFAULT_SETTINGS_NAME = "Contentful Jumpstart";

// =============================================================================
// Content Type Configuration
// =============================================================================

/**
 * Configuration for each content type.
 *
 * - prefix: URL route prefix for this content type (e.g., "/blog" → /blog/[slug])
 * - label: Human-readable label for UI display (e.g., sitemaps, navigation)
 * - fieldOption: The exact string shown in Contentful's "Dynamic Content" field dropdown
 *                (includes emoji prefix, e.g., "📄 Blog Post"). Only needed for content
 *                types that can be listed in a contentHub.
 */
type ContentTypeConfig = {
  /** URL route prefix (e.g., "/blog" for /blog/[slug] routes) */
  prefix: string;
  /** Human-readable label for UI display */
  label: string;
  /** Exact field option value from Contentful's "Dynamic Content" dropdown (with emoji) */
  fieldOption?: string;
};

/**
 * Central configuration for all content types.
 *
 * Single source of truth for:
 * - Route prefixes used in URL building
 * - UI labels for display in sitemaps, filters, etc.
 * - Contentful field options for the "Dynamic Content" dropdown in contentHub
 */
export const CONTENT_TYPES: Record<string, ContentTypeConfig> = {
  blogPost: {
    prefix: "/blog",
    label: "Blog",
    fieldOption: "📄 Blog Post",
  },
  caseStudy: {
    prefix: "/case-studies",
    label: "Case Studies",
    fieldOption: "📄 Case Study",
  },
  component: {
    prefix: "/component",
    label: "Components",
  },
  contentHub: {
    prefix: "",
    label: "Content Hubs",
  },
  event: {
    prefix: "/events",
    label: "Events",
    fieldOption: "🗓️ Event",
  },
  location: {
    prefix: "/locations",
    label: "Locations",
    fieldOption: "📍 Location",
  },
  person: {
    prefix: "/person",
    label: "People",
    fieldOption: "👤 Person",
  },
  supportArticle: {
    prefix: "/support",
    label: "Support",
    fieldOption: "📄 Support Article",
  },
  uniquePage: {
    prefix: "",
    label: "Pages",
  },
};

/**
 * Maps Contentful field option values to content type IDs.
 * Used to resolve "Dynamic Content" dropdown selections in contentHub.
 * Derived from CONTENT_TYPES fieldOption values.
 */
export const DYNAMIC_CONTENT_TYPE_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(CONTENT_TYPES)
    .filter(([, config]) => config.fieldOption !== undefined)
    .map(([id, config]) => [config.fieldOption!, id])
);

// =============================================================================
// Sorting Configuration
// =============================================================================

/**
 * Maps content type IDs to their date field for sorting.
 *
 * Used by Dynamic Collection to sort entries by the appropriate date field.
 * Content types not listed here fall back to `sys.updatedAt`.
 *
 * @example
 * ```ts
 * const orderByField = CONTENT_TYPE_ORDER_FIELDS[contentTypeId];
 * // blogPost → "fields.publishDate"
 * // event → "fields.eventStart"
 * // caseStudy → undefined (uses sys.updatedAt)
 * ```
 */
export const CONTENT_TYPE_ORDER_FIELDS: Record<string, string> = {
  blogPost: "fields.publishDate",
  event: "fields.eventStart",
};

// =============================================================================
// Pagination Configuration
// =============================================================================

/** Number of items per page for paginated content (e.g., contentHub listings). */
export const ITEMS_PER_PAGE = 12;

/** Fixed item count for dynamicCollection listings (no Load More — use viewMoreLink for full list). */
export const DYNAMIC_COLLECTION_PAGE_SIZE = 3;
