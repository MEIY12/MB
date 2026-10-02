/**
 * Support Article Panel Component
 *
 * Renders the core content of a support article without any wrapper.
 * Used by tabs, and can be embedded in other contexts like accordions.
 */
import { usePreviewProps } from "@/components/preview";
import { type TypedEntry, type WithClassName } from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import type { TypeSupportArticleSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type SupportArticlePanelProps = WithClassName<TypedEntry<TypeSupportArticleSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Support Article's core content.
 *
 * Structure:
 * - Rich text body
 *
 * This is the "panel" variant - no heading, no wrapper chrome.
 * Used directly in tabs, or can be composed into other layouts.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={supportArticleEntry} layoutType="panel" />
 * ```
 */
export function SupportArticlePanel({ sys, fields, className }: SupportArticlePanelProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { body } = fields;

  return (
    <article className={className} data-component="support-article" data-variant="panel">
      <ContentfulRichText document={body} {...getProps("body")} />
    </article>
  );
}
