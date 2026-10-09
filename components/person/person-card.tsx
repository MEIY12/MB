/**
 * Person Card Component
 *
 * Type-specific card (`layoutType="card"`) — avatar, name, "View Person" button.
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { extractPersonDisplayData, resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypePersonSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type PersonCardProps = WithClassName<TypedEntry<TypePersonSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Person as a type-specific card for use in lists and grids.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={personEntry} layoutType="card" />
 * ```
 */
export function PersonCard(props: PersonCardProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { avatar } = fields;
  const { fullName } = extractPersonDisplayData(fields);
  const { getByKey } = useMicrocopy();

  return (
    <Card
      variant="simple"
      className={cn("h-full", className)}
      data-component="person"
      data-variant="card"
    >
      {avatar && (
        <CardThumbnail className="rounded-lg" {...getProps("avatar")}>
          <ComponentResolver data={avatar} layoutType="avatar" />
        </CardThumbnail>
      )}
      <CardHeader className="p-0">
        <CardTitle {...getProps("firstName")}>{fullName}</CardTitle>
      </CardHeader>
      <CardFooter className="mt-auto p-0">
        <Button variant="default" size="responsive" asChild>
          <Link href={resolveEntryUrl(props as Entry)}>
            {getByKey("person.viewPersonLabel", "View Person")}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
