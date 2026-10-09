/**
 * Content Hub Filters
 *
 * Client component for filtering content by type in a ContentHub.
 * Uses microcopy for localized labels.
 */
"use client";

import { useMicrocopy } from "@/components/global-settings";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { buildQueryString } from "@/lib/utils";

// =============================================================================
// Constants
// =============================================================================

/**
 * Fallback labels for content types when microcopy is not configured.
 * Microcopy keys follow the pattern: contentType.{id} (e.g., "contentType.blogPost")
 */
const CONTENT_TYPE_FALLBACK_LABELS: Record<string, string> = {
  person: "People",
  blogPost: "Blog Posts",
  caseStudy: "Case Studies",
  supportArticle: "Support Articles",
  location: "Locations",
  event: "Events",
};

// =============================================================================
// Types
// =============================================================================

type ContentHubFiltersProps = {
  contentTypeIds: string[];
  activeFilter: string | undefined;
};

// =============================================================================
// Helpers
// =============================================================================

function buildFilterUrl(filterId: string | undefined) {
  return buildQueryString({ filter: filterId });
}

// =============================================================================
// Component
// =============================================================================

/**
 * Filter bar for selecting content types to display.
 * Resolves display labels from microcopy with fallbacks.
 */
export function ContentHubFilters({ contentTypeIds, activeFilter }: ContentHubFiltersProps) {
  const { getByKey } = useMicrocopy();

  /**
   * Gets the display label for a content type.
   * Tries microcopy first, falls back to hardcoded labels.
   */
  const getContentTypeLabel = (contentTypeId: string): string => {
    const fallback = CONTENT_TYPE_FALLBACK_LABELS[contentTypeId] || contentTypeId;
    return getByKey(`contentType.${contentTypeId}`, fallback);
  };

  return (
    <nav
      aria-label={getByKey("contentHub.filtersAriaLabel", "Content filters")}
      className="mb-8 flex flex-wrap items-center gap-2"
    >
      <span className="text-muted-foreground text-sm font-medium">
        {getByKey("contentHub.filterLabel", "Type")}
      </span>

      <Button
        variant={!activeFilter ? "default" : "outline"}
        size="sm"
        asChild
        aria-current={!activeFilter ? "page" : undefined}
      >
        <Link href={buildFilterUrl(undefined)}>{getByKey("contentHub.filterAll", "All")}</Link>
      </Button>

      {contentTypeIds.map((contentTypeId) => {
        const isActive = activeFilter === contentTypeId;
        return (
          <Button
            key={contentTypeId}
            variant={isActive ? "default" : "outline"}
            size="sm"
            asChild
            aria-current={isActive ? "page" : undefined}
          >
            <Link href={buildFilterUrl(contentTypeId)}>{getContentTypeLabel(contentTypeId)}</Link>
          </Button>
        );
      })}
    </nav>
  );
}
