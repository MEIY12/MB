/**
 * Location Editorial Card Component
 *
 * 50/50 promo card (`layoutType="editorial"`) — image, name, address/phone, CTA.
 * `layout` prop controls which side the image renders on for Alternating Stack collections.
 */
import { MapPinIcon, PhoneIcon } from "@phosphor-icons/react/ssr";
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { resolveEntryUrl } from "@/lib/contentful";
import { type GeocodedAddress, formatShortAddress } from "@/lib/geocoding";
import { cn } from "@/lib/utils";
import type { TypeLocationSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type LocationEditorialCardProps = WithClassName<TypedEntry<TypeLocationSkeleton>> & {
  /** Pre-geocoded address passed from parent (via extraProps) */
  address?: GeocodedAddress | null;
  /** Which side the thumbnail renders on; overridden by Alternating Stack collections */
  layout?: "Left" | "Right";
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Location as a 50/50 editorial card with a Read More button.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={locationEntry} layoutType="editorial" />
 * ```
 */
export function LocationEditorialCard(props: LocationEditorialCardProps) {
  const { sys, fields, className, address, layout = "Right" } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { locationName, editorialThumbnail, phone, address: coordinates } = fields;
  const { getByKey } = useMicrocopy();

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="location"
        data-variant="editorial"
      >
        {editorialThumbnail && (
          <CardThumbnail
            className={cn(layout === "Left" && "@lg:order-2")}
            {...getProps("editorialThumbnail")}
          >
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
          <div className="flex gap-2">
            <Button variant="default" size="responsive" asChild>
              <Link href={resolveEntryUrl(props as Entry)}>
                {getByKey("location.viewLocationLabel", "View Location")}
              </Link>
            </Button>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
