/**
 * Alert Component
 *
 * Renders contextual alert messages with different severity levels.
 * Supports Caution, Default, Informational, and Warning types.
 */
import { usePreviewProps } from "@/components/preview";
import type { TypedEntry, WithClassName } from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { cn } from "@/lib/utils";
import type { TypeAlertSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type AlertProps = WithClassName<TypedEntry<TypeAlertSkeleton>>;

type AlertType = "Caution" | "Default" | "Informational" | "Warning";

type AlertConfig = {
  icon: string;
  containerClass: string;
  iconClass: string;
};

// =============================================================================
// Configuration
// =============================================================================

export const alertStyles: Record<AlertType, AlertConfig> = {
  Default: {
    icon: "Bell",
    containerClass: "bg-secondary border-secondary-foreground/20",
    iconClass: "text-secondary-foreground",
  },
  Informational: {
    icon: "Info",
    containerClass: "bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800",
    iconClass: "text-blue-600 dark:text-blue-400",
  },
  Warning: {
    icon: "Warning",
    containerClass: "bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-800",
    iconClass: "text-amber-600 dark:text-amber-400",
  },
  Caution: {
    icon: "WarningOctagon",
    containerClass: "bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800",
    iconClass: "text-red-600 dark:text-red-400",
  },
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an Alert with contextual styling based on severity.
 *
 * Structure:
 * - Icon indicating alert type
 * - Optional heading text
 * - Optional rich text message
 *
 * Alert Types:
 * - Default: Neutral styling for general notices
 * - Informational: Blue styling for helpful information
 * - Warning: Amber styling for cautionary messages
 * - Caution: Red styling for critical/error messages
 *
 * @example
 * ```tsx
 * <ComponentResolver data={alertEntry} />
 * ```
 */
export function Alert({ sys, fields, className }: AlertProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { type = "Default", heading, message } = fields;
  const config = alertStyles[type];

  return (
    // in-[section] is used to apply padding to the alert when it is inside the main page vs as an announcement banner above the navbar
    <div
      role="alert"
      className={cn(
        "relative left-1/2 w-screen -translate-x-1/2 p-4 in-[section]:p-8",
        config.containerClass,
        className
      )}
      data-component="alert"
      data-variant="default"
    >
      <div className="container flex items-center justify-center gap-3 px-4 in-[section]:items-start in-[section]:justify-start">
        <PhosphorIcon
          name={config.icon}
          className={cn("mt-0.5 h-5 w-5 shrink-0", config.iconClass)}
        />
        <div className="mobile:flex-col mobile:items-start mobile:gap-0 flex items-center gap-2 space-y-1 in-[section]:block">
          {heading && (
            <p className="mb-0 leading-tight font-medium" {...getProps("heading")}>
              {heading}
            </p>
          )}
          {message && (
            <div className="text-sm [&_p]:leading-relaxed">
              <ContentfulRichText document={message} {...getProps("message")} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
