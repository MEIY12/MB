/**
 * Location Component
 *
 * Renders a location page from Contentful with name, address, contact info, and hours.
 * Used automatically by ComponentResolver for "location" content type.
 */
import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Link } from "@/components/ui/link";
import { CONTENT_TYPES } from "@/lib/contentful";
import type { GeocodedAddress } from "@/lib/geocoding";
import { cn } from "@/lib/utils";
import type { TypeLocationSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

/** Time slot for operating hours */
interface TimeSlot {
  open: string;
  close: string;
}

/** Daily operating hours configuration */
interface DayHours {
  isOpen: boolean;
  is24Hours: boolean;
  slots: TimeSlot[];
}

/** Operating hours structure - flexible JSON from Contentful */
interface OperatingHours {
  monday?: DayHours;
  tuesday?: DayHours;
  wednesday?: DayHours;
  thursday?: DayHours;
  friday?: DayHours;
  saturday?: DayHours;
  sunday?: DayHours;
}

type LocationProps = WithClassName<TypedEntry<TypeLocationSkeleton>> & {
  /** Geocoded address from the page route */
  address?: GeocodedAddress | null;
  /** Locale for formatting (e.g., "en-US", "de-DE") */
  locale?: string;
};

// =============================================================================
// Helpers
// =============================================================================

/**
 * Parses a time string (e.g., "09:00" or "13:00") into a Date object for formatting.
 * Uses a fixed date (Jan 1, 2000) since we only care about the time portion.
 */
function parseTimeString(time: string): Date {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes);
  return date;
}

/**
 * Formats a time string for display using locale-specific formatting.
 * e.g., "13:00" becomes "1:00 PM" for en-US or "13:00" for de-DE.
 */
function formatTime(time: string, locale: string): string {
  const date = parseTimeString(time);
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/**
 * Formats a time slot for display (e.g., "9:00 AM - 5:00 PM" for en-US).
 */
function formatTimeSlot(slot: TimeSlot, locale: string): string {
  return `${formatTime(slot.open, locale)} - ${formatTime(slot.close, locale)}`;
}

/**
 * Formats daily operating hours for display.
 * Handles closed days, 24-hour operation, and multiple time slots.
 */
function formatDayHours(dayHours: DayHours, locale: string, closedLabel: string): string {
  if (!dayHours.isOpen) {
    return closedLabel;
  }

  if (dayHours.is24Hours) {
    return "24 Hours";
  }

  if (dayHours.slots.length === 0) {
    return closedLabel;
  }

  return dayHours.slots.map((slot) => formatTimeSlot(slot, locale)).join(", ");
}

/** Day order for consistent display */
const DAY_ORDER = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

type DayKey = (typeof DAY_ORDER)[number];

/**
 * Builds a day → hours map for the location hero's operatingHours display.
 */
function toOperatingHoursRecord(
  hours: OperatingHours,
  locale: string,
  closedLabel: string
): Record<string, string> {
  const record: Record<string, string> = {};
  for (const day of DAY_ORDER) {
    const dayHours = hours[day as DayKey];
    if (dayHours !== undefined) {
      record[day] = formatDayHours(dayHours, locale, closedLabel);
    }
  }
  return record;
}

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Location Page with address, contact info, and operating hours.
 *
 * Structure:
 * - A header with breadcrumbs, location name, editorial thumbnail, and contact details
 * - Operating hours section
 *
 * @example
 * ```tsx
 * <ComponentResolver data={locationEntry} layoutType="page" extraProps={{ address }} />
 * ```
 */
export function Location({ sys, fields, address, locale = "en-US", className }: LocationProps) {
  const {
    locationName,
    editorialThumbnail,
    address: coordinates,
    phone,
    email,
    operatingHours,
  } = fields;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { getByKey } = useMicrocopy();

  const closedLabel = getByKey("location.closedLabel", "Closed");
  const hoursRecord = operatingHours
    ? toOperatingHoursRecord(operatingHours as OperatingHours, locale, closedLabel)
    : undefined;
  const sortedHours = hoursRecord
    ? DAY_ORDER.filter((day) => hoursRecord[day] !== undefined).map(
        (day) => [day.charAt(0).toUpperCase() + day.slice(1), hoursRecord[day]] as const
      )
    : [];

  const locationLabel = getByKey("location.breadcrumbLabel", CONTENT_TYPES.location.label);
  const locationStr =
    address?.formatted ?? (coordinates ? `${coordinates.lat}, ${coordinates.lon}` : undefined);

  return (
    <article className={className} data-component="location" data-variant="page">
      <header className="fullBleed bg-muted min-h-[150px] md:min-h-[250px]">
        <div className="relative container grid gap-8 py-12 md:grid-cols-2 md:py-24">
          <div className="flex flex-col justify-center">
            <Breadcrumb items={[{ label: locationLabel, href: CONTENT_TYPES.location.prefix }]} />
            <h1
              className="mb-6 text-4xl leading-tight font-bold md:text-5xl"
              {...getProps("locationName")}
            >
              {locationName}
            </h1>

            <dl className="mb-6 space-y-4 text-sm">
              {locationStr && (
                <div>
                  <dt className="font-medium">{getByKey("location.addressLabel", "Address")}</dt>
                  <dd className="text-muted-foreground" {...getProps("address")}>
                    {locationStr}
                  </dd>
                  {coordinates && (
                    <dd className="mt-1">
                      <Link
                        href={`https://www.google.com/maps?q=${coordinates.lat},${coordinates.lon}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        {getByKey("location.viewMapLabel", "View on Map")}
                      </Link>
                    </dd>
                  )}
                </div>
              )}
              {phone && (
                <div>
                  <dt className="font-medium">{getByKey("location.phoneLabel", "Phone")}</dt>
                  <dd {...getProps("phone")}>
                    <Link href={`tel:${phone}`} className="text-primary hover:underline">
                      {phone}
                    </Link>
                  </dd>
                </div>
              )}
              {email && (
                <div>
                  <dt className="font-medium">{getByKey("location.emailLabel", "Email")}</dt>
                  <dd {...getProps("email")}>
                    <Link href={`mailto:${email}`} className="text-primary hover:underline">
                      {email}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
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

      {sortedHours.length > 0 && (
        <section className="container">
          <h2 className="sectionHeading">
            {getByKey("location.hoursLabel", "Hours of Operation")}
          </h2>
          <dl className="grid gap-2 md:max-w-md" {...getProps("operatingHours")}>
            {sortedHours.map(([day, hours]) => (
              <div
                key={day}
                className={cn("border-border flex justify-between gap-4 border-b py-2")}
              >
                <dt className="font-medium">{day}</dt>
                <dd className="text-muted-foreground">{hours}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </article>
  );
}
