/**
 * Flex Fragment Accordion Component
 *
 * Renders a flex fragment as an accordion item with heading trigger.
 * Uses FlexFragmentPanel for the accordion body.
 */
import { usePreviewProps } from "@/components/preview";
import type { TypedEntry, WithClassName } from "@/components/rendering";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { TypeFlexFragmentSkeleton } from "@/types/contentful";

import { FlexFragmentPanel } from "./flex-fragment-panel";

// =============================================================================
// Types
// =============================================================================

type FlexFragmentProps = WithClassName<TypedEntry<TypeFlexFragmentSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a FlexFragment as an accordion item.
 *
 * Structure:
 * - Trigger: heading
 * - Content: FlexFragmentPanel (body + buttons)
 *
 * @example
 * ```tsx
 * <ComponentResolver data={flexFragmentEntry} layoutType="accordion" />
 * ```
 */
export function FlexFragmentAccordion(props: FlexFragmentProps) {
  const { sys, fields, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { heading } = fields;

  return (
    <AccordionItem
      value={sys.id}
      className={className}
      data-component="flex-fragment"
      data-variant="accordion"
    >
      <AccordionTrigger {...getProps("heading")}>{heading}</AccordionTrigger>
      <AccordionContent>
        <FlexFragmentPanel {...props} />
      </AccordionContent>
    </AccordionItem>
  );
}
