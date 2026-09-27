/**
 * Icon Text Component
 *
 * A helper component for rendering text with an optional icon.
 * Handles icon positioning (start/end) automatically based on icon configuration.
 */
import { type IconData, PhosphorIcon } from "@/components/ui/phosphor-icon";

// =============================================================================
// Types
// =============================================================================

type IconTextProps = {
  /** Icon configuration from Contentful (componentName, weight, position) */
  icon?: IconData;
  /** Size of the icon in pixels (default: 16) */
  size?: number;
  /** Text or elements to display alongside the icon */
  children: React.ReactNode;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders text with an optional icon, respecting icon position settings.
 *
 * The icon can appear at the start or end of the text based on the
 * `icon.position` property from Contentful.
 *
 * @example
 * ```tsx
 * // Icon at start (default)
 * <IconText icon={{ componentName: "House", weight: "regular" }}>
 *   Home
 * </IconText>
 *
 * // Icon at end
 * <IconText icon={{ componentName: "ArrowRight", position: "end" }}>
 *   Next
 * </IconText>
 *
 * // No icon (just renders children)
 * <IconText>Plain Text</IconText>
 * ```
 */
export function IconText({ icon, size = 16, children }: IconTextProps) {
  // If no icon configured, just render children
  if (!icon?.componentName) {
    return <span>{children}</span>;
  }

  const iconElement = (
    <PhosphorIcon name={icon.componentName} weight={icon.weight} size={size} className="shrink-0" />
  );

  return (
    <span className="inline-flex items-center gap-2">
      {icon.position !== "end" && iconElement}
      <span>{children}</span>
      {icon.position === "end" && iconElement}
    </span>
  );
}
