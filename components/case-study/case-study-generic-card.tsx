/**
 * Case Study Generic Card Component
 *
 * Uniform card tile (`layoutType="generic"`) — image, title, challenge teaser.
 */
import type { Entry } from "contentful";

import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { CardDescription, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCaseStudySkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type CaseStudyGenericCardProps = WithClassName<TypedEntry<TypeCaseStudySkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a case study as a uniform card tile; uses `challenge` for the description.
 */
export function CaseStudyGenericCard(props: CaseStudyGenericCardProps) {
  const { fields, className } = props;
  const { title, editorialThumbnail, challenge } = fields;

  return (
    <CardLink
      href={resolveEntryUrl(props as Entry)}
      className={cn("pt-0", className)}
      data-component="case-study"
      data-variant="generic"
    >
      {editorialThumbnail && (
        <CardThumbnail>
          <ComponentResolver data={editorialThumbnail} />
        </CardThumbnail>
      )}
      <CardHeader className="h-fit @lg:my-auto @lg:py-4">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{challenge}</CardDescription>
      </CardHeader>
    </CardLink>
  );
}
