/**
 * Call to Action Editorial Card Component
 *
 * 50/50 promo card (`layoutType="editorial"`).
 * `layout` prop controls which side the image renders on for Alternating Stack collections.
 */
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { buttonIconProps, extractClickThroughButtons } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCallToActionSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type CallToActionEditorialCardProps = WithClassName<TypedEntry<TypeCallToActionSkeleton>> & {
  /** Which side the thumbnail renders on; overridden by Alternating Stack collections */
  layout?: "Left" | "Right";
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a CallToAction as a 50/50 editorial promo card.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={callToActionEntry} layoutType="editorial" />
 * ```
 */
export function CallToActionEditorialCard(props: CallToActionEditorialCardProps) {
  const { sys, fields, className, layout = "Right" } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { heading, body, editorialThumbnail, link } = fields;
  const buttons = extractClickThroughButtons(link);

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="call-to-action"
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
          <CardTitle {...getProps("heading")}>{heading}</CardTitle>
          {body && (
            <CardDescription>
              <ContentfulRichText document={body} {...getProps("body")} />
            </CardDescription>
          )}
          {buttons.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {buttons.map((button, index) => {
                const { name, weight } = buttonIconProps(button.icon);
                return (
                  <Button
                    key={button.id}
                    variant={index === 0 ? "default" : "outline"}
                    size="responsive"
                    asChild
                  >
                    <Link href={button.href}>
                      {name && button.icon?.position !== "end" && (
                        <PhosphorIcon name={name} weight={weight} size={16} />
                      )}
                      {button.label}
                      {name && button.icon?.position === "end" && (
                        <PhosphorIcon name={name} weight={weight} size={16} />
                      )}
                    </Link>
                  </Button>
                );
              })}
            </div>
          )}
        </CardHeader>
      </Card>
    </div>
  );
}
