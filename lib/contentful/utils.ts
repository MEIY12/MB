/**
 * Contentful Utilities
 *
 * Helper functions for working with Contentful data.
 * Provides type guards, URL resolution, navigation helpers, and data extraction.
 *
 * =============================================================================
 * TABLE OF CONTENTS
 * =============================================================================
 *
 * 1. INTERNAL HELPERS
 *    - getEntryFields()            Safely extract typed fields from an entry
 *    - getEntryArrayField()        Get array field filtering unresolved links
 *
 * 2. ENTRY TYPE HELPERS
 *    - isContentfulEntry()         Type guard for resolved Contentful entries
 *    - getContentType()            Get content type ID from an entry
 *    - getSlug()                   Get slug field from an entry
 *    - cleanEncodedText()          Strip live preview encoding from a string field
 *    - getEntryDisplayTitle()      Get display title from common title fields
 *
 * 3. URL RESOLUTION HELPERS
 *    - buildUrlFromEntry()         Build URL path from entry's type and slug
 *    - resolveLinkUrl()            Resolve URL from a Link entry
 *    - resolveEntryUrl()           Resolve URL from any entry type
 *
 * 4. NAVIGATION ENTRY HELPERS
 *    - getNavChildren()            Get children entries from nav item
 *    - getEditorialCallout()       Get editorial callout entries
 *    - hasNavChildren()            Check if entry has children
 *    - getNavItemData()            Extract all nav data in one call
 *    - filterValidEntries()        Filter array to valid entries only
 *
 * 5. ASSET EXTRACTION HELPERS
 *    - extractAssetData()          Extract image data from Asset reference
 *    - extractCompanyName()        Extract company name from reference
 *    - formatPersonName()          Format first/last into full name
 *
 * 6. PERSON DISPLAY HELPERS
 *    - extractPersonDisplayData()  Extract display-ready person data
 *
 * 7. ENTRY TRAVERSAL HELPERS
 *    - findEntriesByContentType()  Recursively find entries by type
 *
 * 8. PARENT CHAIN HELPERS
 *    - buildPathFromParentChain()  Build full URL from parent hierarchy
 *    - verifyParentChain()         Verify entry matches expected path
 *
 * 9. ATTRIBUTION HELPERS
 *    - isOrganizationEntry()          Check if entry is Organization type
 *    - isPersonEntry()                Check if entry is Person type
 *    - findFirstPersonAttribution()   Find first person in attribution array
 *    - findFirstOrganizationAttribution() Find first organization in attribution
 *    - extractFirstAttributionName()  Get name of first organization in attribution
 *    - extractAttributionBrandColor() Extract brand color from attribution
 *
 * 10. URL HELPERS
 *     - ensureHttpsUrl()            Ensure URL has https protocol
 *
 * 11. MEDIA ACCENT COLOR HELPERS
 *     - extractMediaAccentColor()   Extract accent color hex from MediaWrapper
 *
 * 12. LINK ENTRY HELPERS
 *     - extractLinkData()           Extract label, href, and icon from Link entry
 *
 * 13. CLICK-THROUGH & MEDIA HELPERS
 *     - extractMediaWrapperImageUrl() Extract URL from MediaWrapper entry
 *     - buttonIconProps()            Map CMS icon field to icon name + weight for a Button
 *     - extractClickThroughButtons() Extract buttons from clickThrough / viewMoreLink
 *
 * =============================================================================
 */
import { splitEncoding } from "@contentful/content-source-maps";
import { Entry, EntrySkeletonType } from "contentful";

import { stripQuotes } from "../utils";
import { CONTENT_TYPES } from "./config";
import { type IconData, isContentfulEntry } from "./types";

// =============================================================================
// Internal Helpers
// =============================================================================

/**
 * Safely extracts and casts the fields object from a Contentful entry.
 *
 * This helper reduces repetitive type casting throughout the codebase.
 * The generic parameter allows callers to specify the expected field shape.
 *
 * @param entry - A Contentful entry
 * @returns The entry's fields cast to the specified type
 *
 * @example
 * ```ts
 * // Without helper (verbose):
 * const fields = entry.fields as Record<string, unknown>;
 * const slug = fields.slug as string;
 *
 * // With helper (cleaner):
 * const fields = getEntryFields<{ slug: string }>(entry);
 * const slug = fields.slug;
 * ```
 */
function getEntryFields<T = Record<string, unknown>>(entry: Entry): T {
  return entry.fields as T;
}

/**
 * Gets an array field from an entry, filtering to only resolved entries.
 *
 * Contentful references can be "unresolved links" when the referenced entry
 * is unpublished, deleted, or exceeds the include depth. This helper filters
 * those out automatically, returning only fully resolved entries.
 *
 * @param entry - A Contentful entry
 * @param fieldName - The name of the array field to extract
 * @returns Array of resolved entries (empty if field is missing or has no valid entries)
 *
 * @example
 * ```ts
 * // Field with mix of resolved entries and unresolved links
 * getEntryArrayField(navItem, "children")
 * // => [resolvedEntry1, resolvedEntry2] (unresolved links filtered out)
 *
 * // Field that doesn't exist
 * getEntryArrayField(entry, "nonexistent")
 * // => []
 * ```
 */
function getEntryArrayField(entry: Entry, fieldName: string): Entry[] {
  const fields = getEntryFields(entry);
  const value = fields[fieldName];
  if (!Array.isArray(value)) return [];
  return value.filter(isContentfulEntry) as Entry[];
}

// =============================================================================
// Entry Type Helpers
// =============================================================================

export { isContentfulEntry } from "./types";

/**
 * Gets the content type ID from a Contentful entry.
 *
 * @example
 * ```ts
 * getContentType(entry) // => "blogPost"
 * ```
 */
export function getContentType(entry: Entry): string | null {
  return entry?.sys?.contentType?.sys?.id ?? null;
}

/**
 * Gets the slug field from a Contentful entry.
 * Returns null if the entry doesn't have a slug field.
 *
 * @example
 * ```ts
 * getSlug(blogPost) // => "my-blog-post"
 * ```
 */
export function getSlug(entry: Entry): string | null {
  const fields = getEntryFields<{ slug?: string }>(entry);
  if (!fields.slug) return null;

  // Preview API responses include content source map encoding (invisible Unicode
  // characters) in field values. Strip it before using slugs in URLs or lookups.
  return cleanEncodedText(fields.slug) ?? null;
}

/**
 * Strips Contentful live preview content source map encoding from a string field.
 * No-op for published delivery API responses that omit encoding.
 */
export function cleanEncodedText(value: string | undefined | null): string | undefined {
  if (!value) return undefined;
  const { cleaned } = splitEncoding(value);
  return cleaned || undefined;
}

/**
 * Extracts a display title from a Contentful entry.
 *
 * Different content types use different field names for their primary title.
 * This function checks common title fields in priority order:
 *   1. question - Used by FaqItem
 *   2. heading - Used by FlexFragment
 *   3. title - Used by UniquePage, BlogPost, CaseStudy, Event
 *   4. name - Used by Organization
 *   5. label - Used by Link entries
 *
 * Content types whose title lives in a differently-named field are handled first:
 *   - person       → "First Last" (firstName + lastName)
 *   - location     → locationName
 *   - mediaWrapper → altText
 *   - quote        → quote text truncated to 60 chars, else first attribution's name
 *
 * @param entry - A Contentful entry
 * @param fallback - Fallback text if no title field is found (default: "Untitled")
 * @returns The display title string
 *
 * @example
 * ```ts
 * getEntryDisplayTitle(faqItem)      // => "How do I reset my password?"
 * getEntryDisplayTitle(flexFragment) // => "Getting Started"
 * getEntryDisplayTitle(person)       // => "Jane Doe" (firstName + lastName)
 * getEntryDisplayTitle(unknownEntry) // => "Untitled"
 * getEntryDisplayTitle(entry, "No title") // => "No title" (custom fallback)
 * ```
 */
export function getEntryDisplayTitle(entry: Entry, fallback = "Untitled"): string {
  const fields = getEntryFields<{
    question?: string;
    heading?: string;
    title?: string;
    name?: string;
    label?: string;
    firstName?: string;
    lastName?: string;
    locationName?: string;
    altText?: string;
    quote?: string;
    attribution?: unknown[];
  }>(entry);

  // Types with non-standard title fields
  switch (getContentType(entry)) {
    case "person": {
      const fullName = [fields.firstName, fields.lastName].filter(Boolean).join(" ");
      if (fullName) return fullName;
      break;
    }
    case "location":
      if (fields.locationName) return fields.locationName;
      break;
    case "mediaWrapper":
      if (fields.altText) return fields.altText;
      break;
    case "quote": {
      const text = stripQuotes(fields.quote);
      if (text) return text.length > 60 ? `${text.slice(0, 60).trimEnd()}…` : text;
      // No quote text: fall back to the first attribution's own title (person or org)
      const first = fields.attribution?.find(isContentfulEntry);
      if (first) return getEntryDisplayTitle(first as Entry, fallback);
      break;
    }
  }

  return (
    fields.question || fields.heading || fields.title || fields.name || fields.label || fallback
  );
}

// =============================================================================
// URL Resolution Helpers
// =============================================================================

/**
 * Builds a URL path from an entry based on its content type and slug.
 * Uses configured prefixes for content types that need them.
 *
 * @example
 * ```ts
 * buildUrlFromEntry(blogPost) // => "/blog/my-post"
 * buildUrlFromEntry(uniquePage) // => "/about-us"
 * ```
 */
export function buildUrlFromEntry(entry: Entry): string | null {
  const contentType = getContentType(entry);
  const slug = getSlug(entry);

  if (!slug) return null;

  // For uniquePage and contentHub, use the full parent chain path
  // These content types support hierarchical URLs (e.g., /folder-1/folder-2/page)
  if (contentType === "uniquePage" || contentType === "contentHub") {
    const path = buildPathFromParentChain(entry);
    // Handle "home" slug which maps to root
    return path === "home" ? "/" : `/${path}`;
  }

  const prefix = contentType ? (CONTENT_TYPES[contentType]?.prefix ?? "") : "";
  return prefix ? `${prefix}/${slug}` : `/${slug}`;
}

/**
 * Resolves a URL from a Link entry.
 * Links can have either an external URL (urlTarget) or an internal reference (internalTarget).
 *
 * @example
 * ```ts
 * resolveLinkUrl(externalLink) // => "https://example.com"
 * resolveLinkUrl(internalLink) // => "/about-us"
 * ```
 */
export function resolveLinkUrl(entry: Entry): string | null {
  const fields = getEntryFields<{ urlTarget?: string; internalTarget?: unknown }>(entry);

  // External URL takes priority
  if (fields.urlTarget) {
    return fields.urlTarget;
  }

  // Internal target reference
  if (fields.internalTarget && isContentfulEntry(fields.internalTarget)) {
    return buildUrlFromEntry(fields.internalTarget as Entry);
  }

  return null;
}

/**
 * Resolves a URL from any Contentful entry.
 * Handles different entry types: Link, NavigationItem, or entries with slugs.
 *
 * @example
 * ```ts
 * resolveEntryUrl(link) // => "https://example.com" or "/page-slug"
 * resolveEntryUrl(navItem) // => resolved target URL
 * resolveEntryUrl(blogPost) // => "/blog/post-slug"
 * ```
 */
export function resolveEntryUrl(entry: Entry): string {
  const contentType = getContentType(entry);

  // Link entries have special URL resolution
  if (contentType === "link") {
    return resolveLinkUrl(entry) ?? "#";
  }

  // NavigationItem entries reference a target
  if (contentType === "navigationItem") {
    const fields = getEntryFields<{ target?: unknown }>(entry);
    if (fields.target && isContentfulEntry(fields.target)) {
      const target = fields.target as Entry;
      const targetType = getContentType(target);

      // If target is a Link, resolve it
      if (targetType === "link") {
        return resolveLinkUrl(target) ?? "#";
      }

      return buildUrlFromEntry(target) ?? "#";
    }
    return "#";
  }

  // Default: build URL from slug
  return buildUrlFromEntry(entry) ?? "#";
}

// =============================================================================
// Navigation Entry Helpers
// =============================================================================

/**
 * Common fields for navigation entries.
 * - label: Used by NavigationItem and Link content types
 * - title: Used by page content types (UniquePage, BlogPost, etc.)
 * - description: Optional description shown in mega menu
 * - tag: Optional badge ("Featured" or "New")
 * - icon: Optional icon configuration
 */
export type NavFields = {
  label?: string;
  title?: string;
  description?: string;
  tag?: "Featured" | "New";
  icon?: IconData;
  editorialCallout?: unknown[];
};

/**
 * Extracted data from a navigation entry.
 * Returned by getNavItemData() helper.
 */
export type NavItemData = {
  /** Display label (from label or title field) */
  label: string | undefined;
  /** URL for this item (resolved from entry), null if not resolvable */
  href: string | null;
  /** Optional description text */
  description: string | undefined;
  /** Optional tag badge */
  tag: "Featured" | "New" | undefined;
  /** Optional icon configuration */
  icon: IconData | undefined;
  /** Whether this item has child entries */
  hasChildren: boolean;
  /** Child entries (L2s or L3s) */
  children: Entry[];
  /** Editorial callout entries for mega menu third column */
  editorialCallout: Entry[];
};

/**
 * Gets children entries from a navigation item.
 */
export function getNavChildren(entry: Entry): Entry[] {
  return getEntryArrayField(entry, "children");
}

/**
 * Gets editorial callout entries from a navigation item.
 */
export function getEditorialCallout(entry: Entry): Entry[] {
  return getEntryArrayField(entry, "editorialCallout");
}

/**
 * Checks if an entry has children (for determining if mega menu is needed).
 */
export function hasNavChildren(entry: Entry): boolean {
  return getNavChildren(entry).length > 0;
}

/**
 * Extracts all commonly-used data from a navigation entry.
 *
 * This helper reduces repetitive code across desktop and mobile components
 * by extracting label, href, description, tag, children, and editorialCallout in one call.
 *
 * @example
 * const { label, href, children, hasChildren, editorialCallout } = getNavItemData(entry);
 * if (!label) return null;
 * if (hasChildren) { ... }
 */
export function getNavItemData(entry: Entry): NavItemData {
  const fields = getEntryFields<NavFields>(entry);
  const children = getNavChildren(entry);
  const editorialCallout = getEditorialCallout(entry);

  // Validate icon data structure if present
  const icon = fields.icon as IconData | undefined;
  const validIcon =
    icon && typeof icon.componentName === "string" && icon.componentName.length > 0
      ? icon
      : undefined;

  return {
    label: fields.label || fields.title,
    href: resolveEntryUrl(entry),
    description: fields.description,
    tag: fields.tag,
    icon: validIcon,
    hasChildren: children.length > 0,
    children,
    editorialCallout,
  };
}

/**
 * Filters an array to only include valid Contentful entries.
 *
 * Useful when working with arrays that may contain unresolved links
 * or mixed content. The type guard ensures only fully resolved entries
 * are returned.
 *
 * @example
 * ```ts
 * // Before (verbose):
 * primaryNavigation?.filter((entry): entry is Entry => entry?.sys?.id != null)
 *
 * // After (clean):
 * filterValidEntries(primaryNavigation)
 * ```
 */
export function filterValidEntries(entries: unknown[] | undefined): Entry[] {
  if (!entries) return [];
  return entries.filter(isContentfulEntry);
}

// =============================================================================
// Asset Extraction Helpers
// =============================================================================

/**
 * Data extracted from a Contentful Asset.
 */
export type AssetData = {
  /** Full URL to the image (with https: protocol) */
  url: string;
  /** Alt text for accessibility (falls back to provided fallback) */
  alt: string;
  /** Image width in pixels (if available) */
  width?: number;
  /** Image height in pixels (if available) */
  height?: number;
  /** Content type (e.g., "image/png", "image/svg+xml") */
  contentType?: string;
};

/**
 * Extracts image data from a Contentful Asset reference.
 *
 * Contentful assets have loose typing, so this helper handles the type narrowing
 * and provides sensible fallbacks for alt text.
 *
 * @param asset - The asset field (may be unresolved)
 * @param fallbackAlt - Fallback alt text if no description/title exists
 * @returns AssetData object or null if asset is missing/unresolved
 *
 * @example
 * ```ts
 * // For avatars
 * const avatar = extractAssetData(fields.avatar, fullName);
 * if (avatar) {
 *   <Image src={avatar.url} alt={avatar.alt} fill />
 * }
 *
 * // For logos with dimensions
 * const logo = extractAssetData(settings.logo, "Logo");
 * if (logo) {
 *   <Image src={logo.url} alt={logo.alt} width={logo.width} height={logo.height} />
 * }
 * ```
 */
export function extractAssetData(asset: unknown, fallbackAlt: string): AssetData | null {
  // Check if the asset is resolved (has fields)
  if (!asset || typeof asset !== "object" || !("fields" in asset)) {
    return null;
  }

  const assetFields = (asset as { fields: Record<string, unknown> }).fields;
  const file = assetFields?.file as
    | {
        url?: string;
        contentType?: string;
        details?: { image?: { width?: number; height?: number } };
      }
    | undefined;

  if (!file?.url) {
    return null;
  }

  // Ensure URL has protocol (Contentful returns protocol-relative URLs)
  const url = ensureHttpsUrl(file.url);

  // Use description, then title, then fallback for alt text
  const alt =
    cleanEncodedText(assetFields?.description as string | undefined) ||
    cleanEncodedText(assetFields?.title as string | undefined) ||
    cleanEncodedText(fallbackAlt) ||
    "";

  return {
    url,
    alt,
    width: file.details?.image?.width,
    height: file.details?.image?.height,
    contentType: file.contentType,
  };
}

/**
 * Extracts the company name from a Contentful Company entry reference.
 *
 * @param company - The company reference field (may be unresolved)
 * @returns The company name string or undefined if not available
 *
 * @example
 * ```ts
 * const companyName = extractCompanyName(fields.company);
 * // => "Acme Corp" or undefined
 * ```
 */
export function extractCompanyName(company: unknown): string | undefined {
  if (!isContentfulEntry(company)) {
    return undefined;
  }
  return (company.fields as { name?: string }).name;
}

/**
 * Formats a person's first and last name into a full name string.
 *
 * @example
 * ```ts
 * formatPersonName("Jane", "Doe") // => "Jane Doe"
 * ```
 */
export function formatPersonName(firstName?: string, lastName?: string): string {
  return [firstName, lastName].filter(Boolean).join(" ");
}

// =============================================================================
// Person Display Helpers
// =============================================================================

/**
 * Input fields for extracting person display data.
 * Matches the common fields across Person content type variants.
 */
interface PersonFields {
  firstName?: string;
  lastName?: string;
  company?: unknown;
  role?: string;
}

/**
 * Display-ready data extracted from a Person entry.
 */
export interface PersonDisplayData {
  /** Full name (firstName + lastName) */
  fullName: string;
  /** Company name if available */
  companyName: string | undefined;
  /** Role/title if available */
  role: string | undefined;
}

/**
 * Extracts all display-ready data from a Person entry's fields.
 * Use this to avoid repeating extraction logic across Person components.
 *
 * Note: For avatar images, use extractMediaWrapperImageSource(fields.avatar)
 * rather than extracting the asset here.
 *
 * @example
 * ```ts
 * const { fullName, companyName, role } = extractPersonDisplayData(fields);
 * ```
 */
export function extractPersonDisplayData(fields: PersonFields): PersonDisplayData {
  const fullName = formatPersonName(fields.firstName, fields.lastName);
  return {
    fullName,
    companyName: extractCompanyName(fields.company),
    role: fields.role,
  };
}

// =============================================================================
// URL Helpers
// =============================================================================

/**
 * Ensures a URL has the https protocol.
 * Contentful returns protocol-relative URLs (starting with //) which need a protocol.
 *
 * @example
 * ```ts
 * ensureHttpsUrl("//images.ctfassets.net/...") // => "https://images.ctfassets.net/..."
 * ensureHttpsUrl("https://example.com") // => "https://example.com"
 * ```
 */
export function ensureHttpsUrl(url: string): string {
  return url.startsWith("//") ? `https:${url}` : url;
}

// =============================================================================
// Entry Traversal Helpers
// =============================================================================

/**
 * Recursively traverses a nested Contentful data object and finds all entries
 * with the specified content type, in document order (depth-first).
 *
 * Stops traversal at "page-level" content types (those defined in CONTENT_TYPES)
 * because their nested content belongs to their own page context.
 *
 * This is useful for collecting entries like disclaimers, footnotes, or other
 * inline content types that may be scattered throughout deeply nested content.
 *
 * @param data - The root Contentful entry or any nested object to traverse
 * @param contentType - The content type ID to search for (e.g., "disclaimer")
 * @returns An array of matching entries in the order they appear
 *
 * @example
 * ```ts
 * const disclaimers = findEntriesByContentType(data, "disclaimer");
 * // Returns all disclaimer entries found anywhere in the nested data structure
 * // but stops at page-level entries like blogPost, caseStudy, etc.
 * ```
 */
export function findEntriesByContentType(data: unknown, contentType: string): Entry[] {
  const results: Entry[] = [];
  const visitedEntryIds = new Set<string>();
  const visitedObjects = new WeakSet<object>();

  function traverse(obj: unknown): void {
    // Skip null, undefined, and primitives
    if (!obj || typeof obj !== "object") return;

    // Skip already-traversed objects to prevent circular reference loops
    if (visitedObjects.has(obj)) return;
    visitedObjects.add(obj);

    // Check if this is a Contentful entry
    if (isContentfulEntry(obj)) {
      const entryId = obj.sys.id;
      const entryContentType = obj.sys.contentType?.sys?.id;

      // Add to results if it matches and hasn't been added yet
      if (entryContentType === contentType && !visitedEntryIds.has(entryId)) {
        visitedEntryIds.add(entryId);
        results.push(obj);
      }

      // Stop traversal at nested page-level content types (they have their own page context)
      // Skip this check for the root item so we traverse into it
      if (obj !== data && entryContentType && entryContentType in CONTENT_TYPES) {
        return;
      }
    }

    // Traverse arrays
    if (Array.isArray(obj)) {
      for (const item of obj) {
        traverse(item);
      }
      return;
    }

    // Traverse object properties (including nested fields)
    for (const value of Object.values(obj)) {
      traverse(value);
    }
  }

  traverse(data);
  return results;
}

// =============================================================================
// Parent Chain Helpers
// =============================================================================

/**
 * Builds the full URL path by traversing the parent chain.
 *
 * Given an entry with slug "page" whose parent has slug "folder-2"
 * whose parent has slug "folder-1", returns "folder-1/folder-2/page".
 *
 * @param entry - A Contentful entry with optional parent field
 * @returns The full path built from the parent chain
 *
 * @example
 * ```ts
 * // Entry: { slug: "page", parent: { slug: "folder-2", parent: { slug: "folder-1" } } }
 * buildPathFromParentChain(entry) // => "folder-1/folder-2/page"
 *
 * // Entry: { slug: "about-us", parent: undefined }
 * buildPathFromParentChain(entry) // => "about-us"
 * ```
 */
export function buildPathFromParentChain(entry: Entry): string {
  const segments: string[] = [];
  let current: Entry | null = entry;

  // Traverse up the parent chain, collecting slugs
  while (current) {
    const slug = getSlug(current);
    if (slug) {
      segments.unshift(slug);
    }

    // Get the parent entry
    const fields = getEntryFields<{ parent?: unknown }>(current);
    const parent = fields.parent;

    if (parent && isContentfulEntry(parent)) {
      current = parent as Entry;
    } else {
      current = null;
    }
  }

  return segments.join("/");
}

/**
 * Verifies that an entry's parent chain matches the expected path segments.
 *
 * Used to resolve the correct entry when multiple entries share the same slug.
 * Compares the entry's parent chain against the expected path from root to leaf.
 *
 * @param entry - A Contentful entry with optional parent field
 * @param expectedSegments - The full path segments from root to leaf (e.g., ["folder-1", "folder-2", "page"])
 * @returns True if the entry's parent chain matches the expected segments
 *
 * @example
 * ```ts
 * // Entry with parent chain: folder-1 > folder-2 > page
 * verifyParentChain(entry, ["folder-1", "folder-2", "page"]) // => true
 * verifyParentChain(entry, ["other-folder", "page"]) // => false
 * ```
 */
export function verifyParentChain(entry: Entry, expectedSegments: string[]): boolean {
  const actualPath = buildPathFromParentChain(entry);
  const expectedPath = expectedSegments.join("/");
  return actualPath === expectedPath;
}

// =============================================================================
// Attribution Helpers
// =============================================================================

/**
 * Brand color object shape from Contentful.
 * Used by Organization entries to define brand colors.
 */
export type BrandColor = {
  id: string;
  name: string;
  value: string;
};

/**
 * Checks if an entry is an Organization content type.
 * Returns false for unresolved links or non-entry values.
 */
export function isOrganizationEntry(entry: unknown): boolean {
  return isContentfulEntry(entry) && getContentType(entry) === "organization";
}

/**
 * Checks if an entry is a Person content type.
 * Returns false for unresolved links or non-entry values.
 */
export function isPersonEntry(entry: unknown): boolean {
  return isContentfulEntry(entry) && getContentType(entry) === "person";
}

/**
 * Finds the first person entry in an array of attribution entries.
 * Filters out unresolved links automatically.
 * Returns a type compatible with ComponentResolver.
 *
 * @example
 * ```ts
 * const person = findFirstPersonAttribution(attribution);
 * if (person) {
 *   // Render person avatar
 * }
 * ```
 */
export function findFirstPersonAttribution(
  attribution: unknown[] | undefined
): Entry<EntrySkeletonType, undefined, string> | undefined {
  if (!attribution) return undefined;
  return attribution.filter(isContentfulEntry).find((entry) => isPersonEntry(entry)) as
    Entry<EntrySkeletonType, undefined, string> | undefined;
}

/**
 * Finds the first organization entry in an array of attribution entries.
 * Filters out unresolved links automatically.
 * Returns a type compatible with ComponentResolver.
 *
 * @example
 * ```ts
 * const org = findFirstOrganizationAttribution(attribution);
 * if (org) {
 *   // Render organization logo
 * }
 * ```
 */
export function findFirstOrganizationAttribution(
  attribution: unknown[] | undefined
): Entry<EntrySkeletonType, undefined, string> | undefined {
  if (!attribution) return undefined;
  return attribution.filter(isContentfulEntry).find((entry) => isOrganizationEntry(entry)) as
    Entry<EntrySkeletonType, undefined, string> | undefined;
}

/**
 * Returns the `name` field of the first Organization in an attribution array.
 * Convenience wrapper over `findFirstOrganizationAttribution` for the common
 * "supertitle = customer name" case on case studies, testimonials, etc.
 *
 * @param attribution - Array of Person or Organization entries (may include unresolved links)
 * @returns The organization name or undefined if none present
 */
export function extractFirstAttributionName(
  attribution: unknown[] | undefined
): string | undefined {
  const first = findFirstOrganizationAttribution(attribution);
  if (!first || !isContentfulEntry(first)) return undefined;
  return (first as { fields: { name?: string } }).fields.name ?? undefined;
}

/**
 * Extracts the brand color hex value from an attribution array.
 * - If first attribution is an Organization, returns its brandColor
 * - If first attribution is a Person, returns their company's brandColor
 * Filters out unresolved links automatically.
 *
 * @param attribution - Array of Person or Organization entries (may include unresolved links)
 * @returns The hex color string (e.g., "#1770e5") or undefined
 *
 * @example
 * ```ts
 * const brandColorHex = extractAttributionBrandColor(fields.attribution);
 * if (brandColorHex) {
 *   // Apply as background color
 * }
 * ```
 */
export function extractAttributionBrandColor(
  attribution: unknown[] | undefined
): string | undefined {
  if (!attribution || attribution.length === 0) return undefined;

  // Filter to only resolved entries
  const resolvedEntries = attribution.filter(isContentfulEntry);
  if (resolvedEntries.length === 0) return undefined;

  const firstAttribution = resolvedEntries[0];

  // If first attribution is an Organization, return its brandColor directly
  if (isOrganizationEntry(firstAttribution)) {
    const fields = getEntryFields<{ brandColor?: BrandColor }>(firstAttribution);
    return fields.brandColor?.value;
  }

  // If first attribution is a Person, check if they have a company
  if (isPersonEntry(firstAttribution)) {
    const fields = getEntryFields<{ company?: unknown }>(firstAttribution);
    const company = fields.company;

    if (company && isContentfulEntry(company)) {
      const companyFields = getEntryFields<{ brandColor?: BrandColor }>(company as Entry);
      return companyFields.brandColor?.value;
    }
  }

  return undefined;
}

// =============================================================================
// Media Accent Color Helpers
// =============================================================================

/**
 * Accent color object shape from Contentful MediaWrapper.
 * Used for image accent colors that can be applied as backgrounds.
 */
export type AccentColor = {
  id: string;
  name: string;
  value: string;
};

/**
 * Extracts the accent color hex value from a MediaWrapper entry.
 *
 * @param mediaWrapper - A MediaWrapper entry (may be unresolved)
 * @returns The hex color string (e.g., "#1770e5") or undefined
 *
 * @example
 * ```ts
 * const accentColorHex = extractMediaAccentColor(fields.media);
 * if (accentColorHex) {
 *   // Apply as background color
 * }
 * ```
 */
export function extractMediaAccentColor(mediaWrapper: unknown): string | undefined {
  if (!isContentfulEntry(mediaWrapper)) return undefined;

  const fields = getEntryFields<{ accentColor?: AccentColor }>(mediaWrapper as Entry);
  return fields.accentColor?.value;
}

// =============================================================================
// Link Entry Helpers
// =============================================================================

/**
 * Data extracted from a Link content type entry.
 */
export type LinkData = {
  /** Display label for the link */
  label: string | undefined;
  /** URL to navigate to */
  href: string;
  /** Optional icon configuration */
  icon: IconData | undefined;
};

/**
 * Extracts data from a Link content type entry.
 *
 * This helper standardizes how Link entries are processed, extracting
 * the label, resolved URL, and optional icon configuration.
 *
 * @param entry - A Contentful entry (should be a Link content type)
 * @returns LinkData object with label, href, and icon, or null if not a valid link
 *
 * @example
 * ```ts
 * const linkData = extractLinkData(entry);
 * if (linkData) {
 *   // => { label: "Learn More", href: "/about", icon: { componentName: "ArrowRight", ... } }
 * }
 * ```
 */
export function extractLinkData(entry: Entry): LinkData | null {
  const contentType = getContentType(entry);
  if (contentType !== "link") return null;

  const fields = getEntryFields<{
    label?: string;
    icon?: IconData;
  }>(entry);

  const href = resolveEntryUrl(entry);
  if (!href || href === "#") return null;

  // Validate icon data structure if present
  const icon = fields.icon as IconData | undefined;
  const validIcon =
    icon && typeof icon.componentName === "string" && icon.componentName.length > 0
      ? icon
      : undefined;

  return {
    label: fields.label,
    href,
    icon: validIcon,
  };
}

// =============================================================================
// Click-Through Helpers
// =============================================================================

/**
 * Data extracted from a clickThrough entry for rendering as a button.
 */
export type ClickThroughButton = {
  /** Contentful entry id — stable React key */
  id: string;
  /** Display label for the button */
  label: string;
  /** URL to navigate to */
  href: string;
  /** Optional icon configuration (from Link entries) */
  icon?: IconData;
};

/**
 * Extracts the image URL from a MediaWrapper entry (mediaWrapper → image → file.url).
 * Returns undefined when the entry or asset is not resolved.
 */
export function extractMediaWrapperImageUrl(mediaWrapper: unknown): string | undefined {
  if (!isContentfulEntry(mediaWrapper)) return undefined;
  const wrapperFields = (mediaWrapper as { fields: Record<string, unknown> }).fields;
  const data = extractAssetData(wrapperFields.image, "");
  return data?.url ?? undefined;
}

/**
 * Maps a CMS link icon field to `PhosphorIcon` props (`name` + `weight`).
 * Returns an empty object when no icon is set.
 */
export function buttonIconProps(icon?: IconData | null): {
  name?: string;
  weight?: "regular" | "fill";
} {
  if (!icon?.componentName) return {};
  return {
    name: icon.componentName,
    weight: icon.weight === "fill" ? "fill" : "regular",
  };
}

/**
 * Extracts button data from an array of clickThrough / viewMoreLink entries.
 * Handles both Link entries (with label and icon fields) and content entries (using title/name).
 *
 * @param entries - Array of entries (Link, BlogPost, UniquePage, ContentHub, etc.)
 * @param fallbackLabel - Label when a Link has none, or a content entry has no title/name.
 *   Defaults to `"Learn More"` for CTAs; pass microcopy (e.g. `"View All"`) for collection view-more.
 * @returns Array of button data with label, href, and optional icon
 *
 * @example
 * ```ts
 * const buttons = extractClickThroughButtons(fields.clickThrough);
 * // => [{ id: "...", label: "Learn More", href: "/about", icon: { componentName: "ArrowRight", ... } }]
 *
 * const viewMore = extractClickThroughButtons(fields.viewMoreLink, "View All");
 * ```
 */
export function extractClickThroughButtons(
  entries: unknown[] | undefined,
  fallbackLabel = "Learn More"
): ClickThroughButton[] {
  if (!entries) return [];

  return entries
    .filter(isContentfulEntry)
    .map((item) => {
      const entry = item as Entry;
      const id = entry.sys.id;
      const contentType = getContentType(entry);

      // For Link entries, use extractLinkData to get all properties including icon
      if (contentType === "link") {
        const linkData = extractLinkData(entry);
        if (!linkData) return null;
        return {
          id,
          label: linkData.label || fallbackLabel,
          href: linkData.href,
          icon: linkData.icon,
        };
      }

      // For content entries, use title or name as label (no icon support)
      const fields = getEntryFields<{ title?: string; name?: string }>(entry);
      const label = fields.title || fields.name || fallbackLabel;
      const href = resolveEntryUrl(entry);
      return href ? { id, label, href } : null;
    })
    .filter((button): button is ClickThroughButton => button !== null);
}
