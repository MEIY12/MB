/**
 * Organization Editorial Card Component
 *
 * 50/50 promo card (`layoutType="editorial"`) — logo, name, industries, headquarters.
 * Also registered as `hero` (no dedicated hero component) for Stack / CMS hero slots.
 * `layout` prop controls which side the logo renders on for Alternating Stack collections.
 */
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Card, CardDescription, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { TypeOrganizationSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type OrganizationEditorialCardProps = WithClassName<TypedEntry<TypeOrganizationSkeleton>> & {
  /** Which side the logo renders on; overridden by Alternating Stack collections */
  layout?: "Left" | "Right";
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an Organization as a 50/50 editorial promo.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={organizationEntry} layoutType="editorial" />
 * ```
 */
export function OrganizationEditorialCard(props: OrganizationEditorialCardProps) {
  const { sys, fields, className, layout = "Left" } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { name, logo, industries, headquarters } = fields;
  const description = [industries?.join(" · "), headquarters].filter(Boolean).join(" — ");

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="organization"
        data-variant="editorial"
      >
        {logo && (
          <CardThumbnail
            className={cn("bg-gray-100 p-6", layout === "Right" && "@lg:order-2")}
            {...getProps("logo")}
          >
            <ComponentResolver data={props} layoutType="avatar" />
          </CardThumbnail>
        )}
        <CardHeader className="h-fit @lg:my-auto @lg:py-4">
          <CardTitle {...getProps("name")}>{name}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
