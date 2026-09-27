/**
 * Person Compact Component
 *
 * Renders a person's name and role/company on a single block.
 * Used inside quote attributions and other tight byline slots.
 */
import type { TypedEntry, WithClassName } from "@/components/rendering";
import { extractPersonDisplayData } from "@/lib/contentful";
import type { TypePersonSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type PersonCompactProps = WithClassName<TypedEntry<TypePersonSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Person's name (bold) with role and company on separate lines.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={personEntry} layoutType="compact" />
 * ```
 */
export function PersonCompact({ fields, className }: PersonCompactProps) {
  const { fullName, role, companyName } = extractPersonDisplayData(fields);

  return (
    <div className={className} data-component="person" data-variant="compact">
      <p className="font-bold">{fullName}</p>
      {role && <p className="text-muted-foreground text-sm">{role}</p>}
      {companyName && <p className="text-muted-foreground text-sm">{companyName}</p>}
    </div>
  );
}
