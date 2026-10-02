/**
 * Location Generic Card Component
 *
 * Uniform card tile (`layoutType="generic"`) — image, name, phone/address.
 */
import { MapPinIcon, PhoneIcon } from "@phosphor-icons/react/ssr";
import type { Entry } from "contentful";

import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { CardDescription, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { resolveEntryUrl } from "@/lib/contentful";
import { type GeocodedAddress, formatShortAddress } from "@/lib/geocoding";
import { cn } from "@/lib/utils";
import type { TypeLocationSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type LocationGenericCardProps = WithClassName<TypedEntry<TypeLocationSkeleton>> & {
  /** Pre-geocoded address passed from parent (via extraProps) */
  address?: GeocodedAddress | null;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Uniform location tile for mixed grids and hubs.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={locationEntry} layoutType="generic" />
 * ```
 */
export function LocationGenericCard(props: LocationGenericCardProps) {
  const { sys, fields, className, address } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { locationName, editorialThumbnail, phone, address: coordinates } = fields;

  return (
    <CardLink
      href={resolveEntryUrl(props as Entry)}
      className={cn("pt-0", className)}
      data-component="location"
      data-variant="generic"
    >
      {editorialThumbnail && (
        <CardThumbnail {...getProps("editorialThumbnail")}>
          <ComponentResolver data={editorialThumbnail} />
        </CardThumbnail>
      )}
      <CardHeader className="h-fit @lg:my-auto @lg:py-4">
        <CardTitle {...getProps("locationName")}>{locationName}</CardTitle>
        <CardDescription>
          {phone && (
            <p
              className="text-muted-foreground mt-1 flex items-center text-sm"
              {...getProps("phone")}
            >
              <PhoneIcon className="mr-2 h-4 w-4" weight="fill" />
              {phone}
            </p>
          )}
          {(address || coordinates) && (
            <p className="text-muted-foreground mt-1 flex items-center text-sm">
              <MapPinIcon className="mr-2 h-4 w-4" weight="fill" />
              {formatShortAddress(address ?? null) || `${coordinates?.lat}, ${coordinates?.lon}`}
            </p>
          )}
        </CardDescription>
      </CardHeader>
    </CardLink>
  );
}
