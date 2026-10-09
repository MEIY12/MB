/**
 * Collection Header Component
 *
 * Shared header component for collection-type components (Collection,
 * DynamicCollection). Renders heading, introduction,
 * and view more buttons with consistent styling.
 */
import type { Document } from "@contentful/rich-text-types";
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { ContentfulRichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { IconText } from "@/components/ui/icon-text";
import { Link } from "@/components/ui/link";
import { type IconData } from "@/components/ui/phosphor-icon";
import {
  extractLinkData,
  getContentType,
  isContentfulEntry,
  resolveEntryUrl,
} from "@/lib/contentful";
import { cn } from "@/lib/utils";

// =============================================================================
// Types
// =============================================================================

type CollectionTheme = "Default" | "Bold";

type ViewMoreLinkEntry = Entry | { sys: { id: string } };

type CollectionHeaderProps = {
  /** Optional heading text */
  heading?: string;
  /** Optional rich text introduction */
  introduction?: Document;
  /** Array of link entries for "View More" buttons */
  viewMoreLink?: (ViewMoreLinkEntry | undefined)[];
  /** Theme variant affecting button and text styling */
  theme?: CollectionTheme;
  /** Additional class names for the header wrapper */
  className?: string;
  /** Additional class names for the heading */
  headingClassName?: string;
  /** Additional class names for the introduction */
  introductionClassName?: string;
  /** Extra DOM attributes (e.g. inspector-mode tags) spread onto the heading. */
  headingProps?: object | null;
  /** Extra DOM attributes (e.g. inspector-mode tags) spread onto the introduction. */
  introductionProps?: object | null;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a collection header with heading, introduction, and view more buttons.
 *
 * Consolidates the repeated header pattern across collection components:
 * - Heading with optional theme styling
 * - Rich text introduction
 * - View more buttons built from Link entries or content entries
 *
 * @example
 * ```tsx
 * <CollectionHeader
 *   heading="Featured Articles"
 *   introduction={introDocument}
 *   viewMoreLink={viewMoreLinks}
 *   theme="Bold"
 * />
 * ```
 */
export function CollectionHeader({
  heading,
  introduction,
  viewMoreLink,
  theme = "Default",
  className,
  headingClassName,
  introductionClassName,
  headingProps,
  introductionProps,
}: CollectionHeaderProps) {
  const { getByKey } = useMicrocopy();

  // Build view more buttons from link entries
  // Link entries use their label and icon, other entries use "View All" microcopy
  const viewMoreButtons = (viewMoreLink ?? [])
    .filter(isContentfulEntry)
    .map((item) => {
      const entry = item as Entry;
      const contentType = getContentType(entry);

      // For Link entries, use extractLinkData to get all properties including icon
      if (contentType === "link") {
        const linkData = extractLinkData(entry);
        if (!linkData) return null;
        return {
          label: linkData.label || getByKey("curatedCollection.viewAllLabel", "View All"),
          href: linkData.href,
          icon: linkData.icon,
        };
      }

      // For content entries, use "View All" microcopy (no icon support)
      const href = resolveEntryUrl(entry);
      if (!href) return null;

      return {
        label: getByKey("curatedCollection.viewAllLabel", "View All"),
        href,
        icon: undefined as IconData | undefined,
      };
    })
    .filter(
      (button): button is { label: string; href: string; icon: IconData | undefined } =>
        button !== null
    );

  const hasContent = heading || introduction || viewMoreButtons.length > 0;

  if (!hasContent) return null;

  return (
    <header className={cn("mb-8", className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1">
          {heading && (
            <h2
              className={cn(
                "text-3xl font-bold",
                theme === "Bold" && "text-primary-foreground",
                headingClassName
              )}
              {...headingProps}
            >
              {heading}
            </h2>
          )}
        </div>
        {viewMoreButtons.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {viewMoreButtons.map((button) => (
              <Button
                key={button.href}
                variant={theme === "Bold" ? "secondary" : "outline"}
                asChild
              >
                <Link href={button.href}>
                  <IconText icon={button.icon} size={16}>
                    {button.label}
                  </IconText>
                </Link>
              </Button>
            ))}
          </div>
        )}
      </div>
      {introduction && (
        <ContentfulRichText
          document={introduction}
          className={cn(
            "mt-4",
            theme === "Bold" && "text-primary-foreground/90",
            introductionClassName
          )}
          {...introductionProps}
        />
      )}
    </header>
  );
}
