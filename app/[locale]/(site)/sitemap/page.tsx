/**
 * Human-Readable Sitemap Route
 *
 * Renders a human-readable sitemap page showing all content where
 * seoMetadata.sitemap is explicitly set to true. Content is organized
 * hierarchically by parent pages, then alphabetically within each section.
 *
 * Route: /[locale]/sitemap
 */
import type { Metadata } from "next";
import { draftMode } from "next/headers";

import { SitemapContent } from "@/components/sitemap";
import type { ContentTypeGroup, SitemapTreeNode } from "@/components/sitemap";
import {
  CONTENT_TYPES,
  DEFAULT_SETTINGS_NAME,
  getHumanSitemapEntries,
  getSettingsByName,
} from "@/lib/contentful";
import type { HumanSitemapEntry } from "@/lib/contentful";
import { getMicrocopy } from "@/lib/contentful";
import type { TypeGlobalSettings, TypeMicrocopy } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type PageProps = {
  params: Promise<{ locale: string }>;
};

// =============================================================================
// Metadata Generation
// =============================================================================

/**
 * Helper to get microcopy value by key with fallback.
 */
function getMicrocopyValue(
  microcopy: TypeMicrocopy<undefined, string>[],
  key: string,
  fallback: string
): string {
  const entry = microcopy.find((m) => m.fields.key === key);
  return entry?.fields.value ?? fallback;
}

/**
 * Generates SEO metadata for the sitemap page.
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const { isEnabled: isPreview } = await draftMode();

  const [settings, microcopy] = await Promise.all([
    getSettingsByName(DEFAULT_SETTINGS_NAME, locale, isPreview),
    getMicrocopy(locale, isPreview),
  ]);

  const typedSettings = settings as TypeGlobalSettings<undefined, string> | null;
  const typedMicrocopy = microcopy as TypeMicrocopy<undefined, string>[];

  const siteName = typedSettings?.fields?.siteName || "";
  const sitemapTitle = getMicrocopyValue(typedMicrocopy, "sitemap.title", "Sitemap");
  const title = siteName ? `${sitemapTitle} | ${siteName}` : sitemapTitle;
  const description = getMicrocopyValue(
    typedMicrocopy,
    "sitemap.metaDescription",
    "Browse all pages and content on our website."
  );

  return {
    title,
    description,
    robots: {
      index: true,
      follow: true,
    },
  };
}

// =============================================================================
// Helpers
// =============================================================================

/**
 * Builds a hierarchical tree from flat page entries.
 * Pages with no parent become root nodes, others are nested under their parent.
 */
function buildPageTree(entries: HumanSitemapEntry[]): SitemapTreeNode[] {
  // Create a map for quick lookup by path
  const entryMap = new Map<string, SitemapTreeNode>();

  // Initialize all nodes
  for (const entry of entries) {
    entryMap.set(entry.path, { entry, children: [] });
  }

  const rootNodes: SitemapTreeNode[] = [];

  // Build parent-child relationships
  for (const entry of entries) {
    const node = entryMap.get(entry.path);
    if (!node) continue;

    if (entry.parentPath) {
      const parentNode = entryMap.get(entry.parentPath);
      if (parentNode) {
        parentNode.children.push(node);
      } else {
        // Parent not in sitemap, treat as root
        rootNodes.push(node);
      }
    } else {
      rootNodes.push(node);
    }
  }

  // Sort children alphabetically at each level
  function sortChildren(nodes: SitemapTreeNode[]): void {
    nodes.sort((a, b) => a.entry.title.localeCompare(b.entry.title));
    for (const node of nodes) {
      sortChildren(node.children);
    }
  }

  sortChildren(rootNodes);

  return rootNodes;
}

/**
 * Groups dynamic content entries by their content type.
 */
function groupByContentType(entries: HumanSitemapEntry[]): ContentTypeGroup[] {
  const groups = new Map<string, HumanSitemapEntry[]>();

  for (const entry of entries) {
    const existing = groups.get(entry.contentType) || [];
    existing.push(entry);
    groups.set(entry.contentType, existing);
  }

  const result: ContentTypeGroup[] = [];

  for (const [contentType, groupEntries] of groups) {
    // Sort entries alphabetically by title
    groupEntries.sort((a, b) => a.title.localeCompare(b.title));

    const config = CONTENT_TYPES[contentType];
    result.push({
      label: config?.label || contentType,
      prefix: config?.prefix || "",
      entries: groupEntries,
    });
  }

  // Sort groups alphabetically by label
  result.sort((a, b) => a.label.localeCompare(b.label));

  return result;
}

// =============================================================================
// Page Component
// =============================================================================

export default async function SitemapRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();

  // 3. Fetch all sitemap entries for this locale
  const entries = await getHumanSitemapEntries(locale, isPreview);

  // 4. Separate page entries from dynamic content entries
  const pageEntries = entries.filter(
    (e) => e.contentType === "uniquePage" || e.contentType === "contentHub"
  );
  const dynamicEntries = entries.filter(
    (e) => e.contentType !== "uniquePage" && e.contentType !== "contentHub"
  );

  // 5. Build hierarchical tree for pages
  const pageTree = buildPageTree(pageEntries);

  // 6. Group dynamic content by type
  const contentGroups = groupByContentType(dynamicEntries);

  return (
    <SitemapContent
      locale={locale}
      pageTree={pageTree}
      contentGroups={contentGroups}
      isEmpty={entries.length === 0}
    />
  );
}
