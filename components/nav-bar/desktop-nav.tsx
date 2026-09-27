/**
 * Desktop Navigation Components
 *
 * Components for the desktop mega menu navigation.
 * These are only visible on md+ screen sizes.
 *
 * Hierarchy:
 * - DesktopNavItem (L1): Top-level menu items
 *   - MegaMenuPanel: Dropdown panel for items with children
 *     - MegaMenuGroup (L2): Section headings within the panel
 *       - MegaMenuLink (L3): Individual links within a group
 *     - EditorialCallout: Third column promotional content
 */
import type { Entry } from "contentful";
import Link from "next/link";
import { useState } from "react";

import { ComponentResolver } from "@/components/rendering";
import { Badge } from "@/components/ui/badge";
import {
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { type IconData, getNavItemData } from "@/lib/contentful";
import { cn } from "@/lib/utils";

// =============================================================================
// Constants
// =============================================================================

/** Mega menu panel widths based on column count */
const PANEL_WIDTHS = {
  1: "w-[300px]",
  2: "w-[500px]",
  3: "w-[700px]",
  withCallout: "w-[900px]",
} as const;

// =============================================================================
// Helpers
// =============================================================================

/**
 * Splits an array into a specified number of columns as evenly as possible.
 *
 * Distribution:
 * - When items <= columns: one item per column (e.g., 3 items, 3 cols → [1], [1], [1])
 * - When items > columns: distribute evenly, earlier columns get extras
 *   (e.g., 5 items, 3 cols → [2], [2], [1])
 *
 * @example
 * splitIntoColumns([1, 2, 3], 3)          // [[1], [2], [3]]
 * splitIntoColumns([1, 2, 3, 4, 5, 6], 3) // [[1, 2], [3, 4], [5, 6]]
 * splitIntoColumns([1, 2, 3, 4, 5], 3)    // [[1, 2], [3, 4], [5]]
 */
function splitIntoColumns<T>(items: T[], columnCount: number): T[][] {
  if (columnCount <= 0 || columnCount === 1) return [items];

  const result: T[][] = Array.from({ length: columnCount }, () => []);

  // When fewer items than columns, put one per column
  if (items.length <= columnCount) {
    items.forEach((item, index) => {
      result[index].push(item);
    });
    return result;
  }

  // Distribute evenly: calculate base items per column and remainder
  const basePerCol = Math.floor(items.length / columnCount);
  const remainder = items.length % columnCount;

  let itemIndex = 0;
  for (let col = 0; col < columnCount; col++) {
    // Earlier columns get one extra item if there's a remainder
    const itemsInThisCol = basePerCol + (col < remainder ? 1 : 0);
    for (let i = 0; i < itemsInThisCol; i++) {
      result[col].push(items[itemIndex++]);
    }
  }

  return result;
}

// =============================================================================
// Components
// =============================================================================

/**
 * Individual link item in the mega menu.
 *
 * Displays the link label, optional icon, optional tag badge, and optional description.
 * Supports optional hover handlers for editorialCallout swapping.
 */
function MegaMenuLink({
  href,
  label,
  description,
  tag,
  icon,
  onMouseEnter,
  onMouseLeave,
}: {
  href: string;
  label: string;
  description?: string;
  tag?: "Featured" | "New";
  icon?: IconData;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  // Default to "start" position if not specified
  const hasIconStart = icon && icon.position !== "end";
  const hasIconEnd = icon?.position === "end";

  return (
    <NavigationMenuLink asChild>
      <Link
        href={href}
        className="group hover:bg-accent block rounded-md p-3 transition-colors"
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        {/* Wrapper div handles the layout */}
        <div className={cn(hasIconStart ? "flex items-start gap-2" : "flex flex-col gap-1")}>
          {/* Icon before - sits to the left of label + description (default position) */}
          {hasIconStart && icon && (
            <PhosphorIcon
              name={icon.componentName}
              weight={icon.weight}
              size={16}
              className="mt-0.5 shrink-0"
            />
          )}

          {/* Content: label + description stacked */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="text-foreground group-hover:text-accent-foreground text-sm font-medium">
                {label}
              </span>
              {/* Icon after - inline with label */}
              {hasIconEnd && (
                <PhosphorIcon name={icon.componentName} weight={icon.weight} size={16} />
              )}
              {tag && <Badge variant={tag.toLowerCase() as "featured" | "new"}>{tag}</Badge>}
            </div>
            {description && (
              <span className="text-muted-foreground line-clamp-2 text-sm">{description}</span>
            )}
          </div>
        </div>
      </Link>
    </NavigationMenuLink>
  );
}

/**
 * L2 group section in the mega menu (heading + L3 links).
 *
 * Renders in two modes:
 * 1. Direct link - when L2 has no children, renders as a single MegaMenuLink
 * 2. Group - when L2 has children, renders as heading + L3 links list
 *
 * Supports hover-based editorialCallout swapping:
 * - If L2 has editorialCallout, hovering shows it in col 3
 * - If L3 has editorialCallout, hovering the L3 link shows it in col 3
 * - On L3 mouse leave, reverts to L2's callout (if any) or L1's default
 */
function MegaMenuGroup({
  entry,
  onCalloutHover,
}: {
  entry: Entry;
  onCalloutHover?: (callout: Entry[] | null) => void;
}) {
  const { label, href, description, tag, icon, hasChildren, children, editorialCallout } =
    getNavItemData(entry);

  const hasL2Callout = editorialCallout.length > 0;

  // Creates hover handlers for callout swapping
  // Used by both L2 (direct link) and L3 items
  const createCalloutHandlers = (itemCallout: Entry[], fallbackCallout: Entry[] | null) => {
    if (!onCalloutHover || itemCallout.length === 0) {
      return { onMouseEnter: undefined, onMouseLeave: undefined };
    }
    return {
      onMouseEnter: () => onCalloutHover(itemCallout),
      onMouseLeave: () => onCalloutHover(fallbackCallout),
    };
  };

  // L2's hover handlers (fallback to null = L1's default)
  const l2Handlers = createCalloutHandlers(editorialCallout, null);

  // Items without a label/title should not render
  if (!label) return null;

  // If this L2 has no children, render as a direct link
  if (!hasChildren) {
    if (!href) return null;

    return (
      <MegaMenuLink
        href={href}
        label={label}
        description={description}
        tag={tag}
        icon={icon}
        {...l2Handlers}
      />
    );
  }

  // L2 with children: render as group heading + L3 links
  return (
    <div
      className="space-y-2"
      onMouseEnter={l2Handlers.onMouseEnter}
      onMouseLeave={l2Handlers.onMouseLeave}
    >
      {/* Group heading - can be a link or plain text */}
      {href ? (
        <Link
          href={href}
          className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 px-3 text-xs font-semibold tracking-wider uppercase transition-colors"
        >
          {icon && icon.position !== "end" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={12} />
          )}
          <span>{label}</span>
          {icon?.position === "end" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={12} />
          )}
          {tag && <Badge variant={tag.toLowerCase() as "featured" | "new"}>{tag}</Badge>}
        </Link>
      ) : (
        <h3 className="text-muted-foreground flex items-center gap-1.5 px-3 text-xs font-semibold tracking-wider uppercase">
          {icon && icon.position !== "end" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={12} />
          )}
          <span>{label}</span>
          {icon?.position === "end" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={12} />
          )}
          {tag && <Badge variant={tag.toLowerCase() as "featured" | "new"}>{tag}</Badge>}
        </h3>
      )}

      {/* L3 links */}
      <ul className="space-y-1">
        {children.map((child, index) => {
          const childData = getNavItemData(child);

          // Skip children without label/title or href
          if (!childData.label || !childData.href) return null;

          // L3's hover handlers (fallback to L2's callout if it has one)
          const l3Handlers = createCalloutHandlers(
            childData.editorialCallout,
            hasL2Callout ? editorialCallout : null
          );

          return (
            <li key={`desktop-l3-${child.sys.id}-${index}`} {...l3Handlers}>
              <MegaMenuLink
                href={childData.href}
                label={childData.label}
                description={childData.description}
                tag={childData.tag}
                icon={childData.icon}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Mega menu panel content for L1 items with children.
 *
 * Column distribution logic:
 * - With editorialCallout: Split children evenly across 2 columns, callout in col 3
 * - Without editorialCallout: Each child gets its own column (up to 3), then split evenly
 *
 * L2/L3 items with their own editorialCallout will temporarily replace
 * the L1's callout on hover.
 */
function MegaMenuPanel({ entry }: { entry: Entry }) {
  const { children, editorialCallout } = getNavItemData(entry);

  // Track which callout to display (L1's default or hovered L2/L3's)
  const [activeCallout, setActiveCallout] = useState<Entry[] | null>(null);

  // Determine the callout to render (hovered item's or L1's default)
  const displayedCallout = activeCallout ?? editorialCallout;
  const hasCallout = displayedCallout.length > 0;

  // Calculate column distribution:
  // - With callout: always 2 content columns (callout takes the 3rd)
  // - Without callout: up to 3 columns based on child count
  const contentColumnCount = hasCallout ? 2 : Math.min(children.length, 3);
  const columns = splitIntoColumns(children, contentColumnCount);

  // Total grid columns (content columns + callout column if present)
  const totalGridCols = hasCallout ? 3 : contentColumnCount;

  // Handler for L2/L3 hover events
  const handleCalloutHover = (callout: Entry[] | null) => {
    setActiveCallout(callout);
  };

  return (
    <NavigationMenuContent>
      <div
        className={cn(
          "grid items-start gap-6 p-6",
          totalGridCols === 1 && PANEL_WIDTHS[1],
          totalGridCols === 2 && `${PANEL_WIDTHS[2]} grid-cols-2`,
          totalGridCols >= 3 && `${PANEL_WIDTHS[3]} grid-cols-3`,
          hasCallout && PANEL_WIDTHS.withCallout
        )}
      >
        {/* Render children split into columns */}
        {columns.map((columnChildren, colIndex) => (
          <div key={colIndex} className="space-y-6">
            {columnChildren.map((child, index) => (
              <MegaMenuGroup
                key={`desktop-l2-${child.sys.id}-${colIndex}-${index}`}
                entry={child}
                onCalloutHover={handleCalloutHover}
              />
            ))}
          </div>
        ))}

        {/* Editorial callout in third column */}
        {hasCallout && (
          <div className="bg-muted/50 flex flex-col gap-4 rounded-lg p-4">
            {displayedCallout.map((calloutEntry, index) => (
              <ComponentResolver
                key={`desktop-callout-${calloutEntry.sys.id}-${index}`}
                // Cast Entry to ComponentResolverInput - safe because editorialCallout entries are resolved
                data={calloutEntry as Parameters<typeof ComponentResolver>[0]["data"]}
                layoutType="menu"
              />
            ))}
          </div>
        )}
      </div>
    </NavigationMenuContent>
  );
}

/**
 * Single navigation item (L1 level) for desktop.
 *
 * Renders differently based on whether it has children:
 * - With children: Shows a trigger button that opens a MegaMenuPanel
 * - Without children: Shows a simple link
 */
export function DesktopNavItem({ entry }: { entry: Entry }) {
  const { label, href, icon, hasChildren } = getNavItemData(entry);

  // Items without a label/title should not render
  if (!label) return null;

  // Item with children: render with mega menu dropdown
  if (hasChildren) {
    return (
      <NavigationMenuItem>
        <NavigationMenuTrigger className="cursor-pointer">
          <span className="flex items-center gap-1.5">
            {icon && icon.position !== "end" && (
              <PhosphorIcon name={icon.componentName} weight={icon.weight} size={16} />
            )}
            <span>{label}</span>
            {icon?.position === "end" && (
              <PhosphorIcon name={icon.componentName} weight={icon.weight} size={16} />
            )}
          </span>
        </NavigationMenuTrigger>
        <MegaMenuPanel entry={entry} />
      </NavigationMenuItem>
    );
  }

  // Simple link item (no children)
  if (href) {
    return (
      <NavigationMenuItem>
        <NavigationMenuLink asChild className={cn(navigationMenuTriggerStyle(), "cursor-pointer")}>
          <Link href={href} className="flex items-center gap-1.5">
            {icon && icon.position !== "end" && (
              <PhosphorIcon name={icon.componentName} weight={icon.weight} size={16} />
            )}
            <span>{label}</span>
            {icon?.position === "end" && (
              <PhosphorIcon name={icon.componentName} weight={icon.weight} size={16} />
            )}
          </Link>
        </NavigationMenuLink>
      </NavigationMenuItem>
    );
  }

  // No href and no children - don't render
  return null;
}
