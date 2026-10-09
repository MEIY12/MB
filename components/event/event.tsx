/**
 * Event Component
 *
 * Renders an event page from Contentful with title, date, location, and RSVP.
 * Used automatically by ComponentResolver for "event" content type.
 */
import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import {
  type CollectionItem,
  ComponentResolver,
  LayoutResolver,
  type TypedEntry,
  type WithClassName,
} from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { CONTENT_TYPES } from "@/lib/contentful";
import type { GeocodedAddress } from "@/lib/geocoding";
import { cn, formatEventDateTime } from "@/lib/utils";
import type { TypeEventSkeleton } from "@/types/contentful";

import { getEventLocationFallbackLabel } from "./event-location";

// =============================================================================
// Types
// =============================================================================

type EventProps = WithClassName<TypedEntry<TypeEventSkeleton>> & {
  /** Related content passed from page route (either from CMS or auto-fetched) */
  relatedContent?: TypedEntry<TypeEventSkeleton>[];
  /** Geocoded address from the page route */
  address?: GeocodedAddress | null;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an Event Page with date, location, RSVP, and related events.
 *
 * Structure:
 * - Header with breadcrumb, title, date/location, RSVP button, and editorial thumbnail
 * - Description body (rich text)
 * - Related events section
 *
 * @example
 * ```tsx
 * <ComponentResolver data={eventEntry} layoutType="page" extraProps={{ relatedContent }} />
 * ```
 */
export function Event({ sys, fields, relatedContent, address, className }: EventProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, eventStart, rsvpLink, eventLocation, eventDescription } =
    fields;
  const { getByKey } = useMicrocopy();
  const eventLabel = getByKey("event.breadcrumbLabel", CONTENT_TYPES.event.label);

  // Prefer reverse-geocoded address; else Location name / coords from the linked entry
  const locationStr = address?.formatted ?? getEventLocationFallbackLabel(eventLocation);

  return (
    <article className={cn("container", className)} data-component="event" data-variant="page">
      <header className="fullBleed bg-muted min-h-[150px] md:min-h-[250px]">
        <div className="relative container grid gap-8 py-12 md:grid-cols-2 md:py-24">
          <div className="flex flex-col justify-center">
            <Breadcrumb items={[{ label: eventLabel, href: CONTENT_TYPES.event.prefix }]} />
            <h1
              className="mb-6 text-4xl leading-tight font-bold md:text-5xl"
              {...getProps("title")}
            >
              {title}
            </h1>
            {eventStart && (
              <p className="text-muted-foreground mb-2 text-sm">
                {formatEventDateTime(eventStart)}
              </p>
            )}
            {locationStr && <p className="text-muted-foreground mb-6 text-sm">{locationStr}</p>}
            {rsvpLink && (
              <Button asChild size="lg" className="w-fit">
                <Link href={rsvpLink} target="_blank" rel="noopener noreferrer">
                  {getByKey("event.rsvpLabel", "RSVP Now")}
                </Link>
              </Button>
            )}
          </div>
        </div>
        {editorialThumbnail && (
          <div
            className="**:h-full md:absolute md:top-0 md:right-0 md:h-full md:w-1/2"
            {...getProps("editorialThumbnail")}
          >
            <ComponentResolver data={editorialThumbnail} extraProps={{ priority: true }} />
          </div>
        )}
      </header>

      <section className="my-12">
        <ContentfulRichText
          document={eventDescription}
          className="readingMeasure"
          {...getProps("eventDescription")}
        />
      </section>

      {relatedContent && relatedContent.length > 0 && (
        <section className="border-border border-t pt-12">
          <h2 className="sectionHeading">{getByKey("event.relatedLabel", "Upcoming Events")}</h2>
          <LayoutResolver
            layout="Default"
            items={relatedContent as CollectionItem[]}
            itemLayoutType="generic"
          />
        </section>
      )}
    </article>
  );
}
