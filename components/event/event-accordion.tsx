/**
 * Event Editorial Accordion Component
 *
 * Renders an event as an accordion row (`layoutType="accordion"`).
 * Uses EventPanel for the accordion body.
 */
import { usePreviewProps } from "@/components/preview";
import { type TypedEntry, type WithClassName } from "@/components/rendering";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { formatEventDateTime } from "@/lib/utils";
import type { TypeEventSkeleton } from "@/types/contentful";

import { EventPanel } from "./event-panel";

// =============================================================================
// Types
// =============================================================================

type EventEditorialAccordionProps = WithClassName<TypedEntry<TypeEventSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an Event as an accordion row (title + date trigger, EventPanel body).
 *
 * @example
 * ```tsx
 * <ComponentResolver data={eventEntry} layoutType="accordion" />
 * ```
 */
export function EventEditorialAccordion(props: EventEditorialAccordionProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, eventStart } = fields;

  return (
    <AccordionItem
      value={sys.id}
      className={className}
      data-component="event"
      data-variant="accordion"
    >
      <AccordionTrigger className="group/trigger hover:no-underline">
        {(title || eventStart) && (
          <div className="flex w-full flex-wrap items-center gap-2">
            {title && (
              <span className="group-hover/trigger:underline" {...getProps("title")}>
                {title}
              </span>
            )}
            {eventStart && (
              <span className="text-muted-foreground ml-auto text-sm">
                {formatEventDateTime(eventStart)}
              </span>
            )}
          </div>
        )}
      </AccordionTrigger>
      <AccordionContent>
        <EventPanel {...props} />
      </AccordionContent>
    </AccordionItem>
  );
}
