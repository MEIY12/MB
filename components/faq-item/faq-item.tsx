/**
 * FAQ Item Component
 *
 * Generic FAQ layout: question heading + rich text answer.
 * Used automatically by ComponentResolver for "faqItem" content type.
 */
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
export function FaqItem({ fields, className }: FaqItemProps) {
  const { answer, question } = fields;

  return (
    <div data-component="faq-item" data-variant="generic">
      <h3 className="text-lg font-semibold">{question}</h3>
      <ContentfulRichText document={answer} className={className} />
    </div>
  );
}
