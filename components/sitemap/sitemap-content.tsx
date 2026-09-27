/**
 * Sitemap Content Component
 *
 * Client component that renders the sitemap content with microcopy support.
 * Displays hierarchical pages and grouped dynamic content.
 */

"use client";

import { useMicrocopy } from "@/components/global-settings";
import { cx } from "@/lib/utils";

import { ContentTypeSection } from "./content-type-section";
import type { ContentTypeGroup } from "./content-type-section";
import { SitemapTreeItem } from "./sitemap-tree";
import type { SitemapTreeNode } from "./sitemap-tree";
import styles from "./sitemap.module.css";

// =============================================================================
// Types
// =============================================================================

interface SitemapContentProps {
  /** Locale for building URLs */
  locale: string;
  /** Hierarchical tree of page entries */
  pageTree: SitemapTreeNode[];
  /** Groups of dynamic content by content type */
  contentGroups: ContentTypeGroup[];
  /** Whether there are any entries at all */
  isEmpty: boolean;
  /** Additional classes */
  className?: string;
}

// =============================================================================
// Component
// =============================================================================

/**
 * Renders the sitemap content with microcopy for all UI strings.
 */
export function SitemapContent({
  locale,
  pageTree,
  contentGroups,
  isEmpty,
  className,
}: SitemapContentProps) {
  const { getByKey } = useMicrocopy();

  return (
    <div className={cx(styles.wrapper, className)}>
      <h1 className={styles.title}>{getByKey("sitemap.title", "Sitemap")}</h1>

      {/* Pages Section */}
      {pageTree.length > 0 && (
        <div className={styles.section}>
          <h2 className={styles.sectionHeading}>{getByKey("sitemap.pagesHeading", "Pages")}</h2>
          <ul className={styles.list}>
            {pageTree.map((node) => (
              <SitemapTreeItem key={node.entry.path} node={node} locale={locale} />
            ))}
          </ul>
        </div>
      )}

      {/* Dynamic Content Sections */}
      {contentGroups.map((group) => (
        <ContentTypeSection key={group.label} group={group} locale={locale} />
      ))}

      {/* Empty State */}
      {isEmpty && (
        <p className={styles.emptyState}>
          {getByKey("sitemap.emptyState", "No pages are currently available in the sitemap.")}
        </p>
      )}
    </div>
  );
}
