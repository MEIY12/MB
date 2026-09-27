/**
 * Sitemap Tree Component
 *
 * Renders a hierarchical tree of pages for the human-readable sitemap.
 * Supports nested pages with proper indentation.
 */
import Link from "next/link";

import type { HumanSitemapEntry } from "@/lib/contentful";

import styles from "./sitemap.module.css";

// =============================================================================
// Types
// =============================================================================

/** Tree node for hierarchical sitemap rendering */
export type SitemapTreeNode = {
  entry: HumanSitemapEntry;
  children: SitemapTreeNode[];
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a tree node and its children recursively.
 */
export function SitemapTreeItem({
  node,
  locale,
  depth = 0,
}: {
  node: SitemapTreeNode;
  locale: string;
  depth?: number;
}) {
  const href = node.entry.path === "home" ? `/${locale}` : `/${locale}/${node.entry.path}`;

  return (
    <li className={styles.listItem}>
      <Link
        href={href}
        className={styles.link}
        style={{ paddingLeft: depth > 0 ? `${depth * 1.5}rem` : undefined }}
      >
        {node.entry.title}
      </Link>
      {node.children.length > 0 && (
        <ul className={styles.nestedList}>
          {node.children.map((child) => (
            <SitemapTreeItem
              key={child.entry.path}
              node={child}
              locale={locale}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
