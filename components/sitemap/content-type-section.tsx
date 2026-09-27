/**
 * Content Type Section Component
 *
 * Renders a group of entries under a content type heading
 * for the human-readable sitemap.
 */
import Link from "next/link";

import type { HumanSitemapEntry } from "@/lib/contentful";

import styles from "./sitemap.module.css";

// =============================================================================
// Types
// =============================================================================

/** Group of entries by content type prefix */
export type ContentTypeGroup = {
  label: string;
  prefix: string;
  entries: HumanSitemapEntry[];
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a group of entries under a content type heading.
 */
export function ContentTypeSection({ group, locale }: { group: ContentTypeGroup; locale: string }) {
  return (
    <div className={styles.section}>
      <h2 className={styles.sectionHeading}>{group.label}</h2>
      <ul className={styles.list}>
        {group.entries.map((entry) => (
          <li key={entry.path}>
            <Link href={`/${locale}/${entry.path}`} className={styles.link}>
              {entry.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
