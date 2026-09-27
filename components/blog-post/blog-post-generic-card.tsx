/**
 * Blog Post Generic Card Component
 *
 * Uniform card tile (`layoutType="generic"`) — image, title, teaser, publish date.
 */
import type { Entry } from "contentful";

import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import {
  CardAction,
  CardDescription,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn, formatPublishDate } from "@/lib/utils";
import type { TypeBlogPostSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type BlogPostGenericCardProps = WithClassName<TypedEntry<TypeBlogPostSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a blog post as a uniform card tile with publish-date supertitle.
 */
export function BlogPostGenericCard(props: BlogPostGenericCardProps) {
  const { fields, className } = props;
  const { title, editorialThumbnail, teaser, publishDate } = fields;

  return (
    <CardLink
      href={resolveEntryUrl(props as Entry)}
      className={cn("pt-0", className)}
      data-component="blog-post"
      data-variant="generic"
    >
      {editorialThumbnail && (
        <CardThumbnail>
          <ComponentResolver data={editorialThumbnail} />
        </CardThumbnail>
      )}
      <CardHeader className="h-fit @lg:my-auto @lg:py-4">
        {publishDate && (
          <CardAction className="text-sm">{formatPublishDate(publishDate)}</CardAction>
        )}
        <CardTitle>{title}</CardTitle>
        <CardDescription>{teaser}</CardDescription>
      </CardHeader>
    </CardLink>
  );
}
