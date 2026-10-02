/**
 * Organization Generic Card Component
 *
 * Uniform card tile (`layoutType="generic"`) — logo, name, industries.
 */
import type { Entry } from "contentful";

import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { CardDescription, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeOrganizationSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type OrganizationGenericCardProps = WithClassName<TypedEntry<TypeOrganizationSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an Organization as a uniform card tile for mixed grids and hubs.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={organizationEntry} layoutType="generic" />
 * ```
 */
export function OrganizationGenericCard(props: OrganizationGenericCardProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { name, logo, industries } = fields;
  const description = industries?.length ? industries.join(" · ") : undefined;

  return (
    <CardLink
      href={resolveEntryUrl(props as Entry)}
      className={cn("pt-0", className)}
      data-component="organization"
      data-variant="generic"
    >
      {logo && (
        <CardThumbnail className="bg-gray-100 p-6" {...getProps("logo")}>
          <ComponentResolver data={props} layoutType="avatar" />
        </CardThumbnail>
      )}
      <CardHeader className="h-fit @lg:my-auto @lg:py-4">
        <CardTitle {...getProps("name")}>{name}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
    </CardLink>
  );
}
