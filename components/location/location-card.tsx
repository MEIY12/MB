/**
 * Location Card Component
 *
 * Type-specific card (`layoutType="card"`) — image, name, Read More button.
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeLocationSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type LocationCardProps = WithClassName<TypedEntry<TypeLocationSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Type-specific location card.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={locationEntry} layoutType="card" />
 * ```
 */
export function LocationCard(props: LocationCardProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { locationName, editorialThumbnail } = fields;
  const { getByKey } = useMicrocopy();

  return (
    <div className="@container h-full">
      <Card
        variant="simple"
        className={cn("h-full", className)}
        data-component="location"
        data-variant="card"
      >
        {editorialThumbnail && (
          <CardThumbnail className="rounded-lg" {...getProps("editorialThumbnail")}>
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardHeader className="p-0">
          <CardTitle {...getProps("locationName")}>{locationName}</CardTitle>
        </CardHeader>
        <CardFooter className="mt-auto p-0">
          <Button variant="default" size="responsive" asChild>
            <Link href={resolveEntryUrl(props as Entry)}>
              {getByKey("location.viewLocationLabel", "View Location")}
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
