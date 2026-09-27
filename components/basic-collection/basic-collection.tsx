/**
 * Basic Collection Component
 *
 * Renders a collection of content items with a heading, introduction, and view more link.
 * Basic content is pre-fetched at the page level and passed via props.
 */
import {
  type CollectionItem,
  type CollectionLayoutType,
  LayoutResolver,
  type TypedEntry,
  type WithClassName,
} from "@/components/rendering";
import { CollectionHeader } from "@/components/ui/collection-header";
import type { TypeBasicCollectionSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type BasicCollectionProps = WithClassName<TypedEntry<TypeBasicCollectionSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Basic Collection with heading, introduction, and view more link.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={basicCollectionEntry} />
 * ```
 */
export function BasicCollection({ fields, className }: BasicCollectionProps) {
  const { heading, introduction, viewMoreLink, items, layout } = fields;

  return (
    <div className={className} data-component="basic-collection" data-variant="generic">
      <CollectionHeader heading={heading} introduction={introduction} viewMoreLink={viewMoreLink} />
      <LayoutResolver
        layout={layout as CollectionLayoutType}
        items={(items ?? []) as CollectionItem[]}
      />
    </div>
  );
}
