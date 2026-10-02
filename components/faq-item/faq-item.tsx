/**
 * FAQ Item Component
 *
 * Generic FAQ layout: question heading + rich text answer.
 * Used automatically by ComponentResolver for "faqItem" content type.
 */
import { usePreviewProps } from "@/components/preview";
import type { TypedEntry, WithClassName } from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import type { TypeFaqItemSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type FaqItemProps = WithClassName<TypedEntry<TypeFaqItemSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a FAQ Item with a question heading and rich text answer.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={faqItemEntry} layoutType="generic" />
 * ```
 */
export function FaqItem({ sys, fields, className }: FaqItemProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { answer, question } = fields;

  return (
    <div data-component="faq-item" data-variant="generic">
      <h3 className="text-lg font-semibold" {...getProps("question")}>
        {question}
      </h3>
      <ContentfulRichText document={answer} className={className} {...getProps("answer")} />
    </div>
  );
}
