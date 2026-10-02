/**
 * Accordion Layout Component
 *
 * Renders collection items in an expandable accordion.
 */
import { getAvailableLayouts } from "@/components/rendering/component-registry";
import { ComponentResolver } from "@/components/rendering/component-resolver";
import type { CollectionItem, LayoutComponentProps } from "@/components/rendering/layout-registry";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { getContentType, getEntryDisplayTitle } from "@/lib/contentful";

// =============================================================================
// Fallback Row
// =============================================================================

/**
 * Wraps an item that has no registered `accordion` layout (person, blogPost, …).
 * Radix requires every child of <Accordion> to be an AccordionItem, so the
 * generic render goes inside a row whose trigger is the entry's display title.
 */
function FallbackAccordionRow({ item }: { item: CollectionItem }) {
  return (
    <AccordionItem value={item.sys.id} data-variant="accordion-fallback">
      <AccordionTrigger>{getEntryDisplayTitle(item as never)}</AccordionTrigger>
      <AccordionContent>
        <ComponentResolver data={item} layoutType="generic" />
      </AccordionContent>
    </AccordionItem>
  );
}

// =============================================================================
// Component
// =============================================================================

/**
 * Renders items in an expandable accordion.
 * Items with a registered `accordion` layout use it; all others get a fallback row.
 */
export function AccordionLayout({ items, className }: LayoutComponentProps) {
  if (!items || items.length === 0) return null;

  return (
    <Accordion type="single" collapsible data-layout="accordion" className={className}>
      {items.map((item) => {
        const contentType = getContentType(item as never);
        const hasAccordion =
          !!contentType && getAvailableLayouts(contentType).includes("accordion");

        return hasAccordion ? (
          <ComponentResolver key={item.sys.id} data={item} layoutType="accordion" />
        ) : (
          <FallbackAccordionRow key={item.sys.id} item={item} />
        );
      })}
    </Accordion>
  );
}
