/**
 * Contentful Public API
 *
 * Single import path for app routes and components: `@/lib/contentful`.
 *
 * This file defines the **public surface** of the Contentful module. Only
 * symbols exported here are intended for use outside `lib/contentful/`.
 * Internal helpers (e.g. `env.ts`, `query-errors.ts`) stay private to avoid
 * coupling routes to implementation details.
 *
 * Start here:
 * - `getClient()` — SDK client factory (client.ts)
 * - `getContentBySlug`, `getPageByPath`, … — query functions (queries.ts)
 * - `buildContentPageMetadata`, `buildPageByPathMetadata` — route metadata (page-helpers.ts)
 * - `ContentSlugPage` — shared slug route rendering (slug-page.tsx)
 * - `ContentfulEntry`, `isContentfulEntry`, … — hand-written types (types.ts)
 */

// =============================================================================
// Client & Config
// =============================================================================

export { getClient } from "./client";
export {
  CONTENT_TYPE_ORDER_FIELDS,
  CONTENT_TYPES,
  DEFAULT_LOCALE,
  DEFAULT_SETTINGS_NAME,
  DYNAMIC_COLLECTION_PAGE_SIZE,
  DYNAMIC_CONTENT_TYPE_MAP,
  ITEMS_PER_PAGE,
} from "./config";
export {
  getEnvironment,
  getP13nClientId,
  getP13nEnvironmentId,
  getSpaceId,
  isP13nEnabled,
} from "./env";

// =============================================================================
// Queries
// =============================================================================

export {
  getBlogPostsByAuthor,
  getContentById,
  getContentBySlug,
  getDisplayNameForContentType,
  getEntriesBySlug,
  getHumanSitemapEntries,
  getListingContent,
  getLocales,
  getMicrocopy,
  getOptimizationPreviewEntries,
  getPageByPath,
  getRecentEntriesByContentType,
  getSettingsByName,
  getSitemapEntriesForContentType,
  getSitemapPageEntries,
  getUniquePageByPath,
  paginateContentful,
  toContentTypeId,
} from "./queries";
export type {
  HumanSitemapEntry,
  OptimizationPreviewEntries,
  PageByPathResult,
  SitemapEntry,
  SitemapSeoData,
} from "./queries";

// =============================================================================
// Entry Utilities
// =============================================================================

export {
  buildPathFromParentChain,
  buildUrlFromEntry,
  buttonIconProps,
  cleanEncodedText,
  ensureHttpsUrl,
  extractAssetData,
  extractAttributionBrandColor,
  extractClickThroughButtons,
  extractCompanyName,
  extractLinkData,
  extractMediaAccentColor,
  extractMediaWrapperImageUrl,
  extractPersonDisplayData,
  filterValidEntries,
  findEntriesByContentType,
  extractFirstAttributionName,
  findFirstOrganizationAttribution,
  findFirstPersonAttribution,
  getContentType,
  getEditorialCallout,
  getEntryDisplayTitle,
  getNavChildren,
  getNavItemData,
  getSlug,
  hasNavChildren,
  isOrganizationEntry,
  isPersonEntry,
  resolveEntryUrl,
  verifyParentChain,
} from "./utils";
export type {
  AssetData,
  ClickThroughButton,
  LinkData,
  NavFields,
  NavItemData,
  PersonDisplayData,
} from "./utils";

// =============================================================================
// Metadata & SEO
// =============================================================================

export { buildMetadata } from "./seo";
export type { BuildMetadataOptions } from "./seo";
export { buildContentPageMetadata, buildPageByPathMetadata } from "./page-helpers";

// =============================================================================
// Rendering
// =============================================================================

export { ContentSlugPage, resolveRelatedContentFromEntryOrRecent } from "./slug-page";
export type {
  ContentSlugPageContext,
  ContentSlugPageOptions,
  ContentSlugPagePrefetchContext,
} from "./slug-page";

// =============================================================================
// Types
// =============================================================================

export { isContentfulEntry } from "./types";
export type { ComponentResolverInput, ContentfulEntry, IconData } from "./types";
