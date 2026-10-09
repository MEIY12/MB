/**
 * Event Card Component
 *
 * Type-specific card (`layoutType="card"`) — image, title, date, View Event button.
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn, formatEventDateTime } from "@/lib/utils";
import type { TypeEventSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type EventCardProps = WithClassName<TypedEntry<TypeEventSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Type-specific event card.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={eventEntry} layoutType="card" />
 * ```
 */
export function EventCard(props: EventCardProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, eventStart } = fields;
  const { getByKey } = useMicrocopy();

  return (
    <div className="@container h-full">
      <Card
        variant="simple"
        className={cn("h-full", className)}
        data-component="event"
        data-variant="card"
      >
        {editorialThumbnail && (
          <CardThumbnail className="rounded-lg" {...getProps("editorialThumbnail")}>
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardHeader className="p-0">
          <CardTitle {...getProps("title")}>{title}</CardTitle>
          {eventStart && (
            <p className="text-muted-foreground text-sm">{formatEventDateTime(eventStart)}</p>
          )}
        </CardHeader>
        <CardFooter className="mt-auto p-0">
          <Button variant="default" size="responsive" asChild>
            <Link href={resolveEntryUrl(props as Entry)}>
              {getByKey("event.viewEventLabel", "View Event")}
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
