/**
 * Blog Post Editorial Card Component
 *
 * 50/50 promo card (`layoutType="editorial"`) — image, title, teaser, authors, CTA.
 * `layout` prop controls which side the image renders on for Alternating Stack collections.
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn, formatPublishDate } from "@/lib/utils";
import type { TypeBlogPostSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type BlogPostEditorialCardProps = WithClassName<TypedEntry<TypeBlogPostSkeleton>> & {
  /** Which side the thumbnail renders on; overridden by Alternating Stack collections */
  layout?: "Left" | "Right";
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Blog Post as a 50/50 editorial card with a Read More button.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={blogPostEntry} layoutType="editorial" />
 * ```
 */
export function BlogPostEditorialCard(props: BlogPostEditorialCardProps) {
  const { sys, fields, className, layout = "Right" } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, teaser, publishDate, author } = fields;
  const { getByKey } = useMicrocopy();

  const hasAuthors = author && author.length > 0;

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="blog-post"
        data-variant="editorial"
      >
        {editorialThumbnail && (
          <CardThumbnail
            className={cn(layout === "Left" && "@lg:order-2")}
            {...getProps("editorialThumbnail")}
          >
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardHeader className="h-fit @lg:my-auto @lg:py-4">
          {publishDate && (
            <CardAction className="text-sm">{formatPublishDate(publishDate)}</CardAction>
          )}
          <CardTitle {...getProps("title")}>{title}</CardTitle>
          <CardDescription>
            {teaser && (
              <p className="mb-8" {...getProps("teaser")}>
                {teaser}
              </p>
            )}
            {hasAuthors && (
              <div className="mb-8">
                <p className="mb-3 font-bold">{getByKey("blog.authorsLabel", "Written by")}</p>
                <div className="mb-4 flex -space-x-2">
                  {author.map((person) => (
                    <ComponentResolver
                      key={person.sys.id}
                      data={person}
                      layoutType="avatar"
                      extraProps={{ variant: "circle" }}
                    />
                  ))}
                </div>
              </div>
            )}
          </CardDescription>
          <div className="flex gap-2">
            <Button variant="default" size="responsive" asChild>
              <Link href={resolveEntryUrl(props as Entry)}>
                {getByKey("blogPost.readMoreLabel", "Read More")}
              </Link>
            </Button>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
