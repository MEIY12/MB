/**
 * Support Article Accordion Component
 *
 * Renders a support article as an accordion row (`layoutType="accordion"`).
 * Uses SupportArticlePanel for the accordion body.
 */
import { type TypedEntry, type WithClassName } from "@/components/rendering";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { TypeSupportArticleSkeleton } from "@/types/contentful";

import { SupportArticlePanel } from "./support-article-panel";

type SupportArticleAccordionProps = WithClassName<TypedEntry<TypeSupportArticleSkeleton>>;

/**
 * Renders a Support Article as an accordion row with panel body.
 */
export function SupportArticleAccordion(props: SupportArticleAccordionProps) {
  const { fields, className } = props;
  const { title } = fields;

  return (
    <AccordionItem
      value={props.sys.id}
      className={className}
      data-component="support-article"
      data-variant="accordion"
    >
      <AccordionTrigger>{title}</AccordionTrigger>
      <AccordionContent>
        <SupportArticlePanel {...props} />
      </AccordionContent>
    </AccordionItem>
  );
}
