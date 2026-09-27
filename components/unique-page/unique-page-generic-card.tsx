/**
 * Unique Page Generic Card Component
 *
 * Uniform card tile (`layoutType="generic"`) — image, title, teaser.
 */
import type { Entry } from "contentful";

import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { CardDescription, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeUniquePageSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type UniquePageGenericCardProps = WithClassName<TypedEntry<TypeUniquePageSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a unique page as a uniform card tile.
 */
export function UniquePageGenericCard(props: UniquePageGenericCardProps) {
  const { fields, className } = props;
  const { title, editorialThumbnail, teaser } = fields;

  return (
    <CardLink
      href={resolveEntryUrl(props as Entry)}
      className={cn("pt-0", className)}
      data-component="unique-page"
      data-variant="generic"
    >
      {editorialThumbnail && (
        <CardThumbnail>
          <ComponentResolver data={editorialThumbnail} />
        </CardThumbnail>
      )}
      <CardHeader className="h-fit @lg:my-auto @lg:py-4">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{teaser}</CardDescription>
      </CardHeader>
    </CardLink>
  );
}
