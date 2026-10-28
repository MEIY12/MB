/**
 * Unique Page Component
 *
 * Renders a unique page from Contentful with hero and content sections.
 * Used automatically by ComponentResolver for "uniquePage" content type.
 */
import { usePreviewProps } from "@/components/preview";
import {
  type CollectionItem,
  ComponentResolver,
  type ComponentResolverInput,
  type ContentfulEntry,
  LayoutResolver,
  type TypedEntry,
  type WithClassName,
} from "@/components/rendering";
import { cn } from "@/lib/utils";
import type { TypeUniquePageSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type UniquePageProps = WithClassName<TypedEntry<TypeUniquePageSkeleton>> & {
  /** Pre-fetched data for Dynamic Collection components, keyed by entry ID */
  dynamicCollectionData?: Record<string, { entries: ContentfulEntry[] }>;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Unique Page with optional hero and content sections.
 *
 * Structure:
 * - An optional hero section (typically a CallToAction), full-bleed
 * - Multiple content sections (any component type)
 *
 * When dynamicCollectionData is provided (from page-level server fetch),
 * top-level Dynamic Collection sections receive listing data via extraProps.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={uniquePageEntry} layoutType="page" />
 * ```
 */
export function UniquePage({ sys, fields, dynamicCollectionData, className }: UniquePageProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { internalName, hero, content } = fields;
  const hasHero = hero && hero.length > 0;

  return (
    <article className={cn("stack", className)} data-component="unique-page" data-variant="page">
      {internalName && <h1 className="srOnly">{internalName}</h1>}

      {hasHero && (
        <div className="fullBleed">
          {hero.length === 1 ? (
            <ComponentResolver data={hero[0]} layoutType="hero" />
          ) : (
            <LayoutResolver
              layout="Carousel"
              items={hero as CollectionItem[]}
              itemLayoutType="hero"
            />
          )}
        </div>
      )}

      {content && content.length > 0 && (
        <div className="stack container">
          {content.map((section: ComponentResolverInput, index: number) => {
            const sectionId = section?.sys?.id;
            // Pass pre-fetched data to Dynamic Collection components
            const sectionExtras =
              sectionId && dynamicCollectionData?.[sectionId]
                ? { dynamicContentEntries: dynamicCollectionData[sectionId].entries }
                : undefined;

            return (
              <ComponentResolver
                key={sectionId ?? index}
                data={section}
                layoutType="editorial"
                extraProps={sectionExtras}
              />
            );
          })}
        </div>
      )}
    </article>
  );
}
