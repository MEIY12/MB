"use client";

/**
 * PhosphorIcon Component
 *
 * A universal, lazy-loaded Phosphor icon component.
 * Dynamically imports icons to avoid bundling all 2000+ icons.
 * Reserves space while loading to prevent layout shift.
 */
import type { IconWeight } from "@phosphor-icons/react";
import { type ComponentType, useEffect, useState } from "react";

import { cn } from "@/lib/utils";

// =============================================================================
// Types
// =============================================================================

export interface PhosphorIconProps {
  /** Pascal case icon name (e.g., "Gear", "House", "CaretDown") */
  name: string;
  /** Icon weight/style. Defaults to "regular" */
  weight?: IconWeight;
  /** Icon size in pixels. Defaults to 20 */
  size?: number;
  /** Additional CSS classes */
  className?: string;
  /** Accessible label (renders as aria-label). If not provided, icon is aria-hidden */
  label?: string;
}

/** Re-export — canonical definition lives in `lib/contentful/types.ts`. */
export type { IconData } from "@/lib/contentful/types";

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Phosphor icon with lazy loading.
 *
 * Uses dynamic imports to load only the icons that are actually used,
 * preventing the entire icon library from being bundled.
 * Reserves space while loading to prevent layout shift.
 *
 * @example
 * ```tsx
 * // Basic usage
 * <PhosphorIcon name="Gear" />
 *
 * // With options
 * <PhosphorIcon name="House" weight="fill" size={24} />
 *
 * // From Contentful IconData
 * <PhosphorIcon name={icon.componentName} weight={icon.weight} />
 * ```
 */
export function PhosphorIcon({
  name,
  weight = "regular",
  size = 20,
  className,
  label,
}: PhosphorIconProps) {
  const [Icon, setIcon] = useState<ComponentType<{
    weight?: IconWeight;
    size?: number;
    className?: string;
    "aria-hidden"?: boolean;
    "aria-label"?: string;
  }> | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;

    import("@phosphor-icons/react").then((mod) => {
      // Access the icon by name from the module
      const IconComponent = mod[name as keyof typeof mod] as
        | ComponentType<{
            weight?: IconWeight;
            size?: number;
            className?: string;
            "aria-hidden"?: boolean;
            "aria-label"?: string;
          }>
        | undefined;

      if (mounted && IconComponent) {
        setIcon(() => IconComponent);
        // Small delay to allow the icon to render before fading in
        requestAnimationFrame(() => {
          if (mounted) setIsLoaded(true);
        });
      }
    });

    return () => {
      mounted = false;
    };
  }, [name]);

  // Reserve space while loading to prevent layout shift
  if (!Icon) {
    return (
      <span
        className={cn("inline-block shrink-0", className)}
        style={{ width: size, height: size }}
        aria-hidden="true"
      />
    );
  }

  return (
    <Icon
      weight={weight}
      size={size}
      className={cn(
        "transition-opacity duration-150",
        isLoaded ? "opacity-100" : "opacity-0",
        className
      )}
      aria-hidden={!label}
      aria-label={label}
    />
  );
}
