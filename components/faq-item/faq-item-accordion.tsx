/**
 * FAQ Item Accordion Component
 *
 * Renders an FAQ entry as an accordion row (`layoutType="accordion"`).
 * Used inside Accordion collection layouts.
 */
import type { TypedEntry, WithClassName } from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { TypeFaqItemSkeleton } from "@/types/contentful";

type FaqItemAccordionProps = WithClassName<TypedEntry<TypeFaqItemSkeleton>>;

/**
 * Renders an FAQ item as an AccordionItem with question/answer.
 */
export function FaqItemAccordion({ sys, fields, className }: FaqItemAccordionProps) {
  const { question, answer } = fields;

  return (
    <AccordionItem
      value={sys.id}
      className={className}
      data-component="faq-item"
      data-variant="accordion"
    >
      <AccordionTrigger>{question}</AccordionTrigger>
      <AccordionContent>
        <ContentfulRichText document={answer} />
      </AccordionContent>
    </AccordionItem>
  );
}
