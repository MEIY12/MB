/**
 * Organization Component
 *
 * Renders an organization entry, text only.
 * Used for displaying company/organization information.
 */
import { type TypedEntry, type WithClassName } from "@/components/rendering";
import type { TypeOrganizationSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type OrganizationCompactProps = WithClassName<TypedEntry<TypeOrganizationSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an Organization logo with name as alt text.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={organizationEntry} layoutType="compact" />
 * ```
 */
export function OrganizationCompact({ fields, className }: OrganizationCompactProps) {
  const { name } = fields;

  return (
    <span className={className} data-component="organization" data-variant="compact">
      {name}
    </span>
  );
}
