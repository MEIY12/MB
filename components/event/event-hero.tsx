/**
 * Event Hero Component
 *
 * Embedded hero-slot / promo band (`layoutType="hero"`) — used in unique-page /
 * content-hub hero fields and curated Stack layouts. Distinct from `page`
 * (own-page chrome, see event.tsx).
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn, formatEventDateTime } from "@/lib/utils";
import type { TypeEventSkeleton } from "@/types/contentful";

import { getEventLocationFallbackLabel } from "./event-location";

// =============================================================================
// Types
// =============================================================================

type EventHeroProps = WithClassName<TypedEntry<TypeEventSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an Event as a two-column promo band (image + title/date/location/CTA).
 *
 * @example
 * ```tsx
 * <ComponentResolver data={eventEntry} layoutType="hero" />
 * ```
 */
export function EventHero(props: EventHeroProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, eventStart, eventLocation } = fields;
  const { getByKey } = useMicrocopy();

  const dateLine = formatEventDateTime(eventStart);
  const locationLabel = getEventLocationFallbackLabel(eventLocation);

  return (
    <div
      className={cn("grid grid-cols-1 gap-8 md:grid-cols-2 md:items-center", className)}
      data-component="event"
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
        {dateLine && <p className="text-muted-foreground mb-2 text-sm font-medium">{dateLine}</p>}
        <h3 className="mb-3 text-2xl font-bold" {...getProps("title")}>
          {title}
        </h3>
        {locationLabel && <p className="text-muted-foreground mb-6 text-sm">{locationLabel}</p>}
        <Button asChild>
          <Link href={resolveEntryUrl(props as Entry)}>
            {getByKey("event.viewEventLabel", "View Event")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
