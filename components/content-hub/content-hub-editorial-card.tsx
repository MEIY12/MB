/**
 * Content Hub Editorial Card Component
 *
 * 50/50 promo card (`layoutType="editorial"`) — image, title, teaser, CTA.
 * `layout` prop controls which side the image renders on for Alternating Stack collections.
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeContentHubSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type ContentHubEditorialCardProps = WithClassName<TypedEntry<TypeContentHubSkeleton>> & {
  /** Which side the thumbnail renders on; overridden by Alternating Stack collections */
  layout?: "Left" | "Right";
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Content Hub as a 50/50 editorial card with a View Hub button.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={contentHubEntry} layoutType="editorial" />
 * ```
 */
export function ContentHubEditorialCard(props: ContentHubEditorialCardProps) {
  const { sys, fields, className, layout = "Right" } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, teaser, editorialThumbnail } = fields;
  const { getByKey } = useMicrocopy();

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="content-hub"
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
          <CardTitle {...getProps("title")}>{title}</CardTitle>
          <CardDescription>
            {teaser && (
              <p className="mb-8" {...getProps("teaser")}>
                {teaser}
              </p>
            )}
          </CardDescription>
          <div className="flex gap-2">
            <Button variant="default" size="responsive" asChild>
              <Link href={resolveEntryUrl(props as Entry)}>
                {getByKey("contentHub.viewHubLabel", "View Hub")}
              </Link>
            </Button>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
