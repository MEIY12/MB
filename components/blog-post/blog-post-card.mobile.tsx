/**
 * Blog Post Card — Mobile Variant
 *
 * Compact horizontal row (thumbnail left, title right) used instead of the
 * stacked web card when rendered inside the mobile route. Registered in the
 * `mobile` map of `components/rendering/configs/blog-post.ts`.
 */
import type { Entry } from "contentful";

import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Link } from "@/components/ui/link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeBlogPostSkeleton } from "@/types/contentful";

type BlogPostCardMobileProps = WithClassName<TypedEntry<TypeBlogPostSkeleton>>;

export function BlogPostCardMobile(props: BlogPostCardMobileProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail } = fields;

  return (
    <Link
      href={resolveEntryUrl(props as Entry)}
      className={cn("container flex items-center gap-3", className)}
      data-component="blog-post"
      data-variant="card-mobile"
    >
      {editorialThumbnail && (
        <div
          className="w-24 shrink-0 overflow-hidden rounded-lg"
          {...getProps("editorialThumbnail")}
        >
          <ComponentResolver data={editorialThumbnail} />
        </div>
      )}
      <h3 className="text-base leading-snug font-semibold" {...getProps("title")}>
        {title}
      </h3>
    </Link>
  );
}
