/**
 * Call to Action Generic Card Component
 *
 * Uniform card tile (`layoutType="generic"`) — image, heading, body, CTA.
 */
import Link from "next/link";

import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { ContentfulPlainText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import {
  CardAction,
  CardDescription,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { extractClickThroughButtons } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCallToActionSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type CallToActionGenericCardProps = WithClassName<TypedEntry<TypeCallToActionSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a CTA as a uniform card tile; click-through link renders as a button.
 */
export function CallToActionGenericCard(props: CallToActionGenericCardProps) {
  const { fields, className } = props;
  const { heading, body, editorialThumbnail, link } = fields;
  const firstButton = extractClickThroughButtons(link)[0];

  return (
    <CardLink
      href={firstButton?.href ?? "#"}
      className={cn("pt-0", className)}
      data-component="call-to-action"
      data-variant="generic"
    >
      {editorialThumbnail && (
        <CardThumbnail>
          <ComponentResolver data={editorialThumbnail} />
        </CardThumbnail>
      )}
      <CardHeader className="h-fit @lg:my-auto @lg:py-4">
        <CardTitle>{heading}</CardTitle>
        {body && (
          <CardDescription>
            <ContentfulPlainText document={body} />
          </CardDescription>
        )}
        {firstButton && (
          <CardAction>
            <Button variant="default" size="responsive" asChild>
              <Link href={firstButton.href}>{firstButton.label}</Link>
            </Button>
          </CardAction>
        )}
      </CardHeader>
    </CardLink>
  );
}
