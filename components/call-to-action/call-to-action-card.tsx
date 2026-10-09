/**
 * Call to Action Card Component
 *
 * Type-specific card (`layoutType="card"`) — image, heading, single CTA button.
 */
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
import { extractClickThroughButtons } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCallToActionSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type CallToActionCardProps = WithClassName<TypedEntry<TypeCallToActionSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a CallToAction as a type-specific card (image, heading, CTA button).
 */
export function CallToActionCard(props: CallToActionCardProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { heading, editorialThumbnail, link } = fields;
  const firstButton = extractClickThroughButtons(link)[0];

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn("h-full", className)}
        data-component="call-to-action"
        data-variant="card"
      >
        {editorialThumbnail && (
          <CardThumbnail className="rounded-lg" {...getProps("editorialThumbnail")}>
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardContent className="p-0">
          <CardHeader className="p-0">
            <CardTitle {...getProps("heading")}>{heading}</CardTitle>
          </CardHeader>
          {firstButton && (
            <CardFooter className="mt-auto p-0">
              <Button variant="default" size="responsive" asChild>
                <Link href={firstButton.href}>{firstButton.label}</Link>
              </Button>
            </CardFooter>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
