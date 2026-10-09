/**
 * Location Hero Component
 *
 * Embedded hero-slot / promo band (`layoutType="hero"`) — used in unique-page /
 * content-hub hero fields and curated Stack layouts. Distinct from `page`
 * (own-page chrome, see location.tsx).
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { CONTENT_TYPES, resolveEntryUrl } from "@/lib/contentful";
import { type GeocodedAddress, formatShortAddress } from "@/lib/geocoding";
import { cn } from "@/lib/utils";
import type { TypeLocationSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type LocationHeroProps = WithClassName<TypedEntry<TypeLocationSkeleton>> & {
  /** Pre-geocoded address passed from parent (via extraProps) */
  address?: GeocodedAddress | null;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Location as a two-column promo band (image + name/address/phone/CTA).
 *
 * @example
 * ```tsx
 * <ComponentResolver data={locationEntry} layoutType="hero" />
 * ```
 */
export function LocationHero(props: LocationHeroProps) {
  const { sys, fields, className, address } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { locationName, editorialThumbnail, phone, address: coordinates } = fields;
  const { getByKey } = useMicrocopy();

  const locationStr =
    formatShortAddress(address ?? null) ||
    (coordinates ? `${coordinates.lat}, ${coordinates.lon}` : undefined);

  return (
    <div
      className={cn("grid grid-cols-1 gap-8 md:grid-cols-2 md:items-center", className)}
      data-component="location"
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
        <p className="text-muted-foreground mb-2 text-sm font-medium">
          {getByKey("location.breadcrumbLabel", CONTENT_TYPES.location.label)}
        </p>
        <h3 className="mb-3 text-2xl font-bold" {...getProps("locationName")}>
          {locationName}
        </h3>
        {locationStr && <p className="text-muted-foreground mb-1 text-sm">{locationStr}</p>}
        {phone && (
          <p className="text-muted-foreground mb-6 text-sm" {...getProps("phone")}>
            {phone}
          </p>
        )}
        <Button asChild>
          <Link href={resolveEntryUrl(props as Entry)}>
            {getByKey("location.viewLocationLabel", "View Location")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
