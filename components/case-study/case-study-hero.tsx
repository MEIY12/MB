/**
 * Case Study Hero Component
 *
 * Embedded hero-slot / promo band (`layoutType="hero"`) — used in unique-page /
 * content-hub hero fields and curated Stack layouts. Distinct from `page`
 * (own-page chrome, see case-study.tsx).
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { CONTENT_TYPES, extractFirstAttributionName, resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCaseStudySkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type CaseStudyHeroProps = WithClassName<TypedEntry<TypeCaseStudySkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Case Study as a two-column promo band (image + supertitle/title/CTA).
 *
 * @example
 * ```tsx
 * <ComponentResolver data={caseStudyEntry} layoutType="hero" />
 * ```
 */
export function CaseStudyHero(props: CaseStudyHeroProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, customer } = fields;
  const { getByKey } = useMicrocopy();

  const customerName = extractFirstAttributionName(customer);

  return (
    <div
      className={cn("grid grid-cols-1 gap-8 md:grid-cols-2 md:items-center", className)}
      data-component="case-study"
      data-variant="hero"
    >
      {editorialThumbnail && (
        <div
          className="relative aspect-video overflow-hidden rounded-lg **:absolute **:inset-0 **:h-full"
          {...getProps("editorialThumbnail")}
        >
          <ComponentResolver data={editorialThumbnail} />
        </div>
      )}
      <div>
        <p className="text-muted-foreground mb-2 text-sm font-medium">
          {customerName ?? getByKey("caseStudy.breadcrumbLabel", CONTENT_TYPES.caseStudy.label)}
        </p>
        <h3 className="mb-3 text-2xl font-bold" {...getProps("title")}>
          {title}
        </h3>
        <Button asChild>
          <Link href={resolveEntryUrl(props as Entry)}>
            {getByKey("caseStudy.viewCaseStudyLabel", "View Case Study")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
