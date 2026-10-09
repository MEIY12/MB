/**
 * Person Hero Component
 *
 * Embedded hero-slot / promo band (`layoutType="hero"`) — used in unique-page /
 * content-hub hero fields and curated Stack layouts. Distinct from `page`
 * (own-page chrome, see person.tsx).
 */
import type { Entry } from "contentful";

import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { extractPersonDisplayData, resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypePersonSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type PersonHeroProps = WithClassName<TypedEntry<TypePersonSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Person as a two-column promo band (avatar + name/role/CTA).
 *
 * @example
 * ```tsx
 * <ComponentResolver data={personEntry} layoutType="hero" />
 * ```
 */
export function PersonHero(props: PersonHeroProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { avatar } = fields;
  const { getByKey } = useMicrocopy();
  const { fullName, role, companyName } = extractPersonDisplayData(fields);
  const profileLine = [role, companyName].filter(Boolean).join(", ");

  return (
    <div
      className={cn("grid grid-cols-1 gap-8 md:grid-cols-2 md:items-center", className)}
      data-component="person"
      data-variant="hero"
    >
      {avatar && (
        <div
          className="relative aspect-video overflow-hidden rounded-lg **:absolute **:inset-0 **:h-full"
          {...getProps("avatar")}
        >
          <ComponentResolver data={avatar} layoutType="avatar" />
        </div>
      )}
      <div>
        {profileLine && (
          <p className="text-muted-foreground mb-2 text-sm font-medium">{profileLine}</p>
        )}
        <h3 className="mb-3 text-2xl font-bold" {...getProps("firstName")}>
          {fullName}
        </h3>
        <Button asChild>
          <Link href={resolveEntryUrl(props as Entry)}>
            {getByKey("person.moreInfoLabel", "More Info")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
