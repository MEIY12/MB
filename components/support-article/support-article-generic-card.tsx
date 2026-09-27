/**
 * Support Article Generic Card Component
 *
 * Uniform card tile (`layoutType="generic"`) — title + teaser, no image.
 */
import type { Entry } from "contentful";

import { type TypedEntry, type WithClassName } from "@/components/rendering";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeSupportArticleSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type SupportArticleGenericCardProps = WithClassName<TypedEntry<TypeSupportArticleSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a support article as a uniform card tile (title + teaser, no image).
 */
export function SupportArticleGenericCard(props: SupportArticleGenericCardProps) {
  const { fields, className } = props;
  const { title, teaser } = fields;

  return (
    <CardLink
      href={resolveEntryUrl(props as Entry)}
      className={cn("pt-0", className)}
      data-component="support-article"
      data-variant="generic"
    >
      <CardHeader className="h-fit @lg:my-auto @lg:py-4">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{teaser}</CardDescription>
      </CardHeader>
    </CardLink>
  );
}
