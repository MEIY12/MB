/**
 * Person Editorial Card Component
 *
 * 50/50 promo card (`layoutType="editorial"`) — avatar, name, role/company, bio, CTA.
 * `layout` prop controls which side the image renders on for Alternating Stack collections.
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/components/ui/link";
import { extractPersonDisplayData, resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypePersonSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type PersonEditorialCardProps = WithClassName<TypedEntry<TypePersonSkeleton>> & {
  /** Which side the avatar renders on; overridden by Alternating Stack collections */
  layout?: "Left" | "Right";
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Person as a 50/50 editorial card with a "More Info" button.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={personEntry} layoutType="editorial" />
 * ```
 */
export function PersonEditorialCard(props: PersonEditorialCardProps) {
  const { sys, fields, className, layout = "Right" } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { avatar, shortBio } = fields;
  const { getByKey } = useMicrocopy();
  const { fullName, role, companyName } = extractPersonDisplayData(fields);
  const profileLine = [role, companyName].filter(Boolean).join(", ");

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="person"
        data-variant="editorial"
      >
        {avatar && (
          <CardThumbnail className={cn(layout === "Left" && "@lg:order-2")} {...getProps("avatar")}>
            <ComponentResolver data={avatar} layoutType="avatar" />
          </CardThumbnail>
        )}
        <CardHeader className="h-fit @lg:my-auto @lg:py-4">
          {profileLine && <CardAction className="text-sm">{profileLine}</CardAction>}
          <CardTitle {...getProps("firstName")}>{fullName}</CardTitle>
          <CardDescription>
            {shortBio && (
              <p className="mb-8" {...getProps("shortBio")}>
                {shortBio}
              </p>
            )}
          </CardDescription>
          <div className="flex gap-2">
            <Button variant="default" size="responsive" asChild>
              <Link href={resolveEntryUrl(props as Entry)}>
                {getByKey("person.moreInfoLabel", "More Info")}
              </Link>
            </Button>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
