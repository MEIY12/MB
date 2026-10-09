/**
 * Call to Action Embedded Block Component
 *
 * Renders a CallToAction as an inline block within rich text (`layoutType="embedded-block"`).
 * Small horizontal card: thumbnail, heading, body, single CTA.
 */
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { ContentfulPlainText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { extractClickThroughButtons } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCallToActionSkeleton } from "@/types/contentful";

type CallToActionEmbeddedBlockProps = WithClassName<TypedEntry<TypeCallToActionSkeleton>>;

/**
 * Renders a CallToAction as a small inline promo card within rich text.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={callToActionEntry} layoutType="embedded-block" />
 * ```
 */
export function CallToActionEmbeddedBlock({
  sys,
  fields,
  className,
}: CallToActionEmbeddedBlockProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { heading, body, editorialThumbnail, link } = fields;
  const firstButton = extractClickThroughButtons(link)[0];

  return (
    <Card
      variant="simple"
      className={cn(
        "not-prose my-8 grid grid-cols-1 gap-4 rounded-lg border bg-gray-50 p-4 sm:grid-cols-3 sm:items-center",
        className
      )}
      data-component="call-to-action"
      data-variant="embedded-block"
    >
      {editorialThumbnail && (
        <CardThumbnail className="rounded-md" {...getProps("editorialThumbnail")}>
          <ComponentResolver data={editorialThumbnail} />
        </CardThumbnail>
      )}
      <CardContent className={cn("p-0", editorialThumbnail ? "sm:col-span-2" : "sm:col-span-3")}>
        <CardHeader className="p-0">
          <CardTitle {...getProps("heading")}>{heading}</CardTitle>
        </CardHeader>
        {body && (
          <CardDescription {...getProps("body")}>
            <ContentfulPlainText document={body} />
          </CardDescription>
        )}
        {firstButton && (
          <CardFooter className="mt-2 p-0">
            <Button variant="default" size="responsive" asChild>
              <Link href={firstButton.href}>{firstButton.label}</Link>
            </Button>
          </CardFooter>
        )}
      </CardContent>
    </Card>
  );
}
