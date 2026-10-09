/**
 * Event Editorial Card Component
 *
 * 50/50 promo card (`layoutType="editorial"`) — image, title, date/location,
 * teaser, View Event + RSVP buttons.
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
import { cn, formatEventDateTime } from "@/lib/utils";
import type { TypeEventSkeleton } from "@/types/contentful";

import { getEventLocationFallbackLabel } from "./event-location";

// =============================================================================
// Types
// =============================================================================

type EventEditorialCardProps = WithClassName<TypedEntry<TypeEventSkeleton>> & {
  /** Which side the thumbnail renders on; overridden by Alternating Stack collections */
  layout?: "Left" | "Right";
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an Event as a 50/50 editorial card with date/location and CTAs.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={eventEntry} layoutType="editorial" />
 * ```
 */
export function EventEditorialCard(props: EventEditorialCardProps) {
  const { sys, fields, className, layout = "Right" } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, eventStart, eventLocation, teaser, rsvpLink } = fields;
  const { getByKey } = useMicrocopy();
  const dateLine = formatEventDateTime(eventStart);
  const locationLabel = getEventLocationFallbackLabel(eventLocation);

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="event"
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
          {dateLine && <CardAction className="text-sm">{dateLine}</CardAction>}
          <CardTitle {...getProps("title")}>{title}</CardTitle>
          <CardDescription>
            {teaser && (
              <p className="mb-4" {...getProps("teaser")}>
                {teaser}
              </p>
            )}
            {locationLabel && <p className="mb-8">{locationLabel}</p>}
          </CardDescription>
          <div className="flex gap-2">
            <Button variant="default" size="responsive" asChild>
              <Link href={resolveEntryUrl(props as Entry)}>
                {getByKey("event.viewEventLabel", "View Event")}
              </Link>
            </Button>
            {rsvpLink && (
              <Button variant="outline" size="responsive" asChild>
                <Link href={rsvpLink} target="_blank" rel="noopener noreferrer">
                  {getByKey("event.rsvpLabel", "RSVP")}
                </Link>
              </Button>
            )}
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
