/**
 * Accordion Layout Component
 *
 * Renders collection items in an expandable accordion.
 */
import { ComponentResolver } from "@/components/rendering/component-resolver";
import type { LayoutComponentProps } from "@/components/rendering/layout-registry";
import { Accordion } from "@/components/ui/accordion";

// =============================================================================
// Component
// =============================================================================

/**
 * Renders items in an expandable accordion.
 * Items are rendered with layoutType="accordion" to use their accordion variant.
 */
export function AccordionLayout({ items, className }: LayoutComponentProps) {
  if (!items || items.length === 0) return null;

  return (
    <Accordion type="single" collapsible data-layout="accordion" className={className}>
      {items.map((item) => (
        <ComponentResolver key={item.sys.id} data={item} layoutType="accordion" />
      ))}
    </Accordion>
  );
}
