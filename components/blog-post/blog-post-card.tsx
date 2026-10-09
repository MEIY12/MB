/**
 * Blog Post Card Component
 *
 * Type-specific card (`layoutType="card"`) — image, title, publish date only.
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeBlogPostSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type BlogPostCardProps = WithClassName<TypedEntry<TypeBlogPostSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a blog post as a type-specific card (image, title, Read More button).
 */
export function BlogPostCard(props: BlogPostCardProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail } = fields;
  const { getByKey } = useMicrocopy();

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn("h-full", className)}
        data-component="blog-post"
        data-variant="card"
      >
        {editorialThumbnail && (
          <CardThumbnail className="rounded-lg" {...getProps("editorialThumbnail")}>
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardContent className="p-0">
          <CardHeader className="p-0">
            <CardTitle {...getProps("title")}>{title}</CardTitle>
          </CardHeader>
          <CardFooter className="mt-auto p-0">
            <Button variant="default" size="responsive" asChild>
              <Link href={resolveEntryUrl(props as Entry)}>
                {getByKey("blogPost.readMoreLabel", "Read More")}
              </Link>
            </Button>
          </CardFooter>
        </CardContent>
      </Card>
    </div>
  );
}
