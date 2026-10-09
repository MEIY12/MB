/**
 * Event Panel Component
 *
 * Renders the core content of an event without title/trigger chrome.
 * Used by tabs, and composed into accordion layout.
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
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

type EventPanelProps = WithClassName<TypedEntry<TypeEventSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an Event's core content: image, date, location, teaser, and CTAs.
 * No title/badge header — used directly in tabs, or composed into accordion layout.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={eventEntry} layoutType="panel" />
 * ```
 */
export function EventPanel(props: EventPanelProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, teaser, eventStart, eventLocation, rsvpLink } = fields;
  const { getByKey } = useMicrocopy();
  const dateLine = formatEventDateTime(eventStart);
  const locationLabel = getEventLocationFallbackLabel(eventLocation);

  return (
    <div className="@container h-full">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] overflow-hidden @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="event"
        data-variant="panel"
      >
        {editorialThumbnail && (
          <CardThumbnail className="@lg:order-2" {...getProps("editorialThumbnail")}>
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardContent className="h-fit @lg:order-1 @lg:my-auto @lg:px-0 @lg:py-4">
          <CardHeader className="p-0">
            <CardTitle {...getProps("title")}>{title}</CardTitle>
          </CardHeader>
          <CardDescription>
            {dateLine && <p className="text-muted-foreground mb-2 text-sm">{dateLine}</p>}
            {locationLabel && <p className="text-muted-foreground mb-4 text-sm">{locationLabel}</p>}
            {teaser && <p {...getProps("teaser")}>{teaser}</p>}
            <div className="mt-4 flex gap-2">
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
          </CardDescription>
        </CardContent>
      </Card>
    </div>
  );
}
