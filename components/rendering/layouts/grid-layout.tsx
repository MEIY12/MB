/**
 * Grid Layout Component
 *
 * Renders collection items in a responsive CSS grid.
 * Supports multiple grid variants with different column configurations.
 */
import { cva } from "class-variance-authority";

import { ComponentResolver } from "@/components/rendering/component-resolver";
import type { LayoutComponentProps } from "@/components/rendering/layout-registry";
import { cn } from "@/lib/utils";

// =============================================================================
// Grid Helpers
// =============================================================================

/**
 * Calculates the optimal number of columns for a grid based on item count.
 * Minimizes empty cells (gaps) in the last row.
 *
 * Rules:
 * - 1-5 items: use that many columns
 * - 6-8 items: find column count (3-5) with fewest gaps
 * - 9+ items: always use 5 columns
 */
function getOptimalColumns(count: number): number {
  if (count <= 0) return 1;
  if (count <= 5) return count;
  if (count >= 9) return 5;

  // For 6-8 items, find optimal columns (3-5) with least gaps
  let bestCols = 5;
  let bestGaps = 5;

  for (let cols = 3; cols <= 5; cols++) {
    const remainder = count % cols;
    const gaps = remainder === 0 ? 0 : cols - remainder;
    if (gaps < bestGaps) {
      bestGaps = gaps;
      bestCols = cols;
    }
  }

  return bestCols;
}

/** Grid column classes based on column count */
const gridColumnClasses: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2 mobile:grid-cols-2 mobile:gap-3",
  3: "grid-cols-1 md:grid-cols-3 mobile:grid-cols-2 mobile:gap-3",
  4: "grid-cols-1 md:grid-cols-2 lg:grid-cols-4 mobile:grid-cols-2 mobile:gap-3",
  5: "grid-cols-1 md:grid-cols-2 lg:grid-cols-5 mobile:grid-cols-2 mobile:gap-3",
};

/** Returns appropriate grid classes for a given item count */
export function getGridClasses(itemCount: number): string {
  const cols = getOptimalColumns(itemCount);
  return gridColumnClasses[cols] ?? gridColumnClasses[5];
}

// =============================================================================
// Grid Variants
// =============================================================================

/** CVA variants for grid layouts */
export const gridVariants = cva("grid gap-6", {
  variants: {
    variant: {
      default: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 mobile:grid-cols-2 mobile:gap-3",
      block: "grid-cols-1",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export type GridVariant = "default" | "block" | "optimal";

// =============================================================================
// Component
// =============================================================================

type GridLayoutProps = LayoutComponentProps & {
  /** Grid variant determining column configuration */
  variant?: GridVariant;
};

/**
 * Renders items in a responsive CSS grid.
 *
 * Variants:
 * - default: 2 cols (md) → 3 cols (lg)
 * - block: Always 1 column
 * - optimal: Calculates best column count based on item count
 */
export function GridLayout({
  items,
  itemLayoutType,
  getItemExtraProps,
  variant = "default",
  className,
}: GridLayoutProps) {
  const resolvedItemLayoutType = itemLayoutType ?? "generic";
  if (!items || items.length === 0) return null;

  // "optimal" variant calculates best columns based on item count
  const gridClasses =
    variant === "optimal"
      ? cn("grid gap-6", getGridClasses(items.length))
      : gridVariants({ variant });

  return (
    <div data-layout="grid" data-variant={variant} className={cn(gridClasses, className)}>
      {items.map((item, index) => (
        <ComponentResolver
          key={item.sys.id}
          data={item}
          layoutType={resolvedItemLayoutType}
          extraProps={getItemExtraProps?.(index, item)}
        />
      ))}
    </div>
  );
}
