/**
 * Event Generic Card Component
 *
 * Uniform card tile (`layoutType="generic"`) — image, title, teaser, date supertitle.
 */
import type { Entry } from "contentful";

import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import {
  CardAction,
  CardDescription,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn, formatEventDateTime } from "@/lib/utils";
import type { TypeEventSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type EventGenericCardProps = WithClassName<TypedEntry<TypeEventSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an event as a uniform card tile with date supertitle.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={eventEntry} layoutType="generic" />
 * ```
 */
export function EventGenericCard(props: EventGenericCardProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, teaser, eventStart } = fields;

  return (
    <CardLink
      href={resolveEntryUrl(props as Entry)}
      className={cn("pt-0", className)}
      data-component="event"
      data-variant="generic"
    >
      {editorialThumbnail && (
        <CardThumbnail {...getProps("editorialThumbnail")}>
          <ComponentResolver data={editorialThumbnail} />
        </CardThumbnail>
      )}
      <CardHeader className="h-fit @lg:my-auto @lg:py-4">
        <CardAction className="text-sm">{formatEventDateTime(eventStart)}</CardAction>
        <CardTitle {...getProps("title")}>{title}</CardTitle>
        <CardDescription {...getProps("teaser")}>{teaser}</CardDescription>
      </CardHeader>
    </CardLink>
  );
}
