/**
 * Event Location Helpers
 *
 * `event.fields.eventLocation` is an array of Location entry links.
 * Dig into the first resolved Location for a display label or coordinates.
 */
import { type TypedEntry, isContentfulEntry } from "@/components/rendering/types";
import type { TypeEventSkeleton, TypeLocationSkeleton } from "@/types/contentful";

type EventLocationField = TypedEntry<TypeEventSkeleton>["fields"]["eventLocation"];

/** First resolved Location entry linked from an event, if any. */
export function getPrimaryEventLocation(
  eventLocation: EventLocationField
): TypedEntry<TypeLocationSkeleton> | undefined {
  const match = eventLocation?.find(isContentfulEntry);
  return match as TypedEntry<TypeLocationSkeleton> | undefined;
}

/**
 * Fallback label when reverse-geocoding is unavailable.
 * Prefers the Location's name, then lat/lon from its address field.
 */
export function getEventLocationFallbackLabel(
  eventLocation: EventLocationField
): string | undefined {
  const location = getPrimaryEventLocation(eventLocation);
  if (!location) return undefined;

  const { locationName, address } = location.fields;
  if (locationName) return locationName;
  if (address) return `${address.lat}, ${address.lon}`;
  return undefined;
}
