/**
 * Carousel Layout Component
 *
 * Renders collection items in a horizontal carousel with navigation.
 * Supports multiple variants: standard card carousel and full-width hero carousel.
 */
import { ComponentResolver } from "@/components/rendering/component-resolver";
import type { LayoutComponentProps } from "@/components/rendering/layout-registry";
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

// =============================================================================
// Types
// =============================================================================

export type CarouselVariant = "single" | "multi";

type CarouselLayoutProps = LayoutComponentProps & {
  /** Carousel variant determining how many items are visible. Inferred from itemLayoutType if not set. */
  variant?: CarouselVariant;
  /** Override default looping behavior */
  loop?: boolean;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders items in a horizontal carousel with navigation.
 *
 * Variants:
 * - single: 1 item visible (full-width), looping, prev/next + dots — used for "hero" items
 * - multi: 3 items visible (responsive: 1→2→3), scrollable, prev/next only — used for "editorial" items
 *
 * `variant` defaults based on `itemLayoutType`: "editorial" → multi, everything else → single.
 */
export function CarouselLayout({
  items,
  itemLayoutType,
  variant,
  loop,
  className,
}: CarouselLayoutProps) {
  if (!items || items.length === 0) return null;

  const resolvedItemLayoutType = itemLayoutType ?? "hero";
  const resolvedVariant = variant ?? (resolvedItemLayoutType === "editorial" ? "multi" : "single");
  const isMulti = resolvedVariant === "multi";

  // Single item doesn't need carousel wrapper
  if (items.length === 1) {
    return (
      <div
        data-layout="carousel"
        data-variant={resolvedVariant}
        className={cn(
          "w-full",
          !isMulti && "relative left-1/2 w-screen -translate-x-1/2 overflow-hidden",
          className
        )}
      >
        <ComponentResolver data={items[0]} layoutType={resolvedItemLayoutType} />
      </div>
    );
  }

  // Single variant: full-width with loop and dots
  // Multi variant: multiple items visible without loop or dots
  const shouldLoop = loop ?? !isMulti;

  return (
    <Carousel
      opts={{ loop: shouldLoop, align: "start" }}
      data-layout="carousel"
      data-variant={resolvedVariant}
      className={cn("w-full", !isMulti && "relative left-1/2 w-screen -translate-x-1/2", className)}
    >
      <CarouselContent className="items-stretch">
        {items.map((item) => (
          <CarouselItem
            key={item.sys.id}
            className={cn(
              "h-auto",
              isMulti && "mobile:basis-1/2 basis-full pl-4 sm:basis-1/2 lg:basis-1/3"
            )}
          >
            <div className={cn("h-full")}>
              <ComponentResolver data={item} layoutType={resolvedItemLayoutType} />
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious className={cn("mobile:hidden hidden md:flex", isMulti && "-left-12")} />
      <CarouselNext className={cn("mobile:hidden hidden md:flex", isMulti && "-right-12")} />
      <CarouselDots />
    </Carousel>
  );
}
