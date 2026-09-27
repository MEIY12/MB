/**
 * Tabs Layout Component
 *
 * Renders collection items in a tabbed interface.
 */
import type { Entry } from "contentful";

import { ComponentResolver } from "@/components/rendering/component-resolver";
import type { LayoutComponentProps } from "@/components/rendering/layout-registry";
import { IconText } from "@/components/ui/icon-text";
import type { IconData } from "@/components/ui/phosphor-icon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getContentType, getEntryDisplayTitle } from "@/lib/contentful";
import { formatEventDateTime } from "@/lib/utils";

// =============================================================================
// Tab Trigger Rendering
// =============================================================================

/**
 * Default tab trigger content renderer.
 *
 * Content-type specific rendering:
 * - FlexFragment: Icon (if present) + heading
 * - Event: Formatted date from eventStart
 * - FaqItem: Question field
 * - Default: Display title (heading, title, name, or label)
 */
function defaultTabTriggerRenderer(entry: Entry): React.ReactNode {
  const contentType = getContentType(entry);
  const fields = entry.fields as Record<string, unknown>;

  switch (contentType) {
    case "flexFragment": {
      const icon = fields.icon as IconData | undefined;
      const heading = fields.heading as string;

      return (
        <IconText icon={icon} size={16}>
          {heading}
        </IconText>
      );
    }

    case "event": {
      const eventStart = fields.eventStart as string | undefined;
      return eventStart ? formatEventDateTime(eventStart) : getEntryDisplayTitle(entry);
    }

    case "faqItem": {
      const question = fields.question as string;
      return question || getEntryDisplayTitle(entry);
    }

    default:
      return getEntryDisplayTitle(entry);
  }
}

// =============================================================================
// Component
// =============================================================================

type TabsLayoutProps = LayoutComponentProps & {
  /** Custom renderer for tab trigger content */
  tabTriggerRenderer?: (entry: Entry) => React.ReactNode;
};

/**
 * Renders items in a tabbed interface.
 *
 * - Tab triggers show content-type specific labels (icon, date, question, or title)
 * - Tab content renders items with layoutType="panel"
 */
export function TabsLayout({
  items,
  className,
  tabTriggerRenderer = defaultTabTriggerRenderer,
}: TabsLayoutProps) {
  if (!items || items.length === 0) return null;

  return (
    <Tabs defaultValue={items[0].sys.id} data-layout="tabs" className={className}>
      <TabsList className="h-auto! flex-wrap items-stretch justify-start">
        {items.map((item) => (
          <TabsTrigger
            key={item.sys.id}
            value={item.sys.id}
            className="h-auto max-w-[350px] py-2 text-left whitespace-normal"
          >
            {tabTriggerRenderer(item as Entry)}
          </TabsTrigger>
        ))}
      </TabsList>
      {items.map((item) => (
        <TabsContent key={item.sys.id} value={item.sys.id}>
          <ComponentResolver data={item} layoutType="panel" />
        </TabsContent>
      ))}
    </Tabs>
  );
}
