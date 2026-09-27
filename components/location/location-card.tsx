/**
 * Location Card Component
 *
 * Type-specific card (`layoutType="card"`) — image, name, Read More button.
 */
import type { Entry } from "contentful";
import Link from "next/link";

import { useMicrocopy } from "@/components/global-settings";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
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
  const { fields, className } = props;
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
          <CardThumbnail className="rounded-lg">
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardHeader className="p-0">
          <CardTitle>{locationName}</CardTitle>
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
