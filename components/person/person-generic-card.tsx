/**
 * Person Generic Card Component
 *
 * Uniform card tile (`layoutType="generic"`) — avatar, name, role/company supertitle, bio.
 */
import type { Entry } from "contentful";

import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import {
  CardAction,
  CardDescription,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { extractPersonDisplayData, resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypePersonSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type PersonGenericCardProps = WithClassName<TypedEntry<TypePersonSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Person as a uniform card tile with role/company supertitle.
 */
export function PersonGenericCard(props: PersonGenericCardProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { avatar, shortBio } = fields;
  const { fullName, role, companyName } = extractPersonDisplayData(fields);
  const supertitle = [role, companyName].filter(Boolean).join(" · ");

  return (
    <CardLink
      href={resolveEntryUrl(props as Entry)}
      className={cn("pt-0", className)}
      data-component="person"
      data-variant="generic"
    >
      {avatar && (
        <CardThumbnail {...getProps("avatar")}>
          <ComponentResolver data={avatar} layoutType="avatar" />
        </CardThumbnail>
      )}
      <CardHeader className="h-fit @lg:my-auto @lg:py-4">
        {supertitle && <CardAction className="text-sm">{supertitle}</CardAction>}
        <CardTitle {...getProps("firstName")}>{fullName}</CardTitle>
        <CardDescription {...getProps("shortBio")}>{shortBio}</CardDescription>
      </CardHeader>
    </CardLink>
  );
}
