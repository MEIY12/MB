/**
 * Blog Post Hero Component
 *
 * Embedded hero-slot / promo band (`layoutType="hero"`) — used in unique-page /
 * content-hub hero fields and curated Stack layouts. Distinct from `page`
 * (own-page chrome, see blog-post.tsx).
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { CONTENT_TYPES, resolveEntryUrl } from "@/lib/contentful";
import { cn, formatPublishDate } from "@/lib/utils";
import type { TypeBlogPostSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type BlogPostHeroProps = WithClassName<TypedEntry<TypeBlogPostSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Blog Post as a two-column promo band (image + title/date/CTA).
 *
 * @example
 * ```tsx
 * <ComponentResolver data={blogPostEntry} layoutType="hero" />
 * ```
 */
export function BlogPostHero(props: BlogPostHeroProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, publishDate } = fields;
  const { getByKey } = useMicrocopy();

  return (
    <div
      className={cn("grid grid-cols-1 gap-8 md:grid-cols-2 md:items-center", className)}
      data-component="blog-post"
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
          {getByKey("blog.breadcrumbLabel", CONTENT_TYPES.blogPost.label)}
        </p>
        <h3 className="mb-3 text-2xl font-bold" {...getProps("title")}>
          {title}
        </h3>
        {publishDate && (
          <p className="text-muted-foreground mb-6 text-sm">{formatPublishDate(publishDate)}</p>
        )}
        <Button asChild>
          <Link href={resolveEntryUrl(props as Entry)}>
            {getByKey("blogPost.readMoreLabel", "Read More")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
