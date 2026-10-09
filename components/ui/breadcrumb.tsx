/**
 * Breadcrumb Component
 *
 * Renders accessible breadcrumb navigation for content pages.
 * Supports multiple levels and can be extended with separators or structured data.
 */
import { Link } from "@/components/ui/link";

// =============================================================================
// Types
// =============================================================================

export type BreadcrumbItem = {
  /** Display label for the breadcrumb item */
  label: string;
  /** URL to link to. If omitted, renders as plain text (useful for current page) */
  href?: string;
};

type BreadcrumbProps = {
  /** Array of breadcrumb items to display */
  items: BreadcrumbItem[];
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders breadcrumb navigation with proper accessibility attributes.
 *
 * @example
 * ```tsx
 * <Breadcrumb items={[{ label: "Blog", href: "/blog" }]} />
 * ```
 *
 * @example Multi-level
 * ```tsx
 * <Breadcrumb items={[
 *   { label: "Support", href: "/support" },
 *   { label: "Getting Started", href: "/support/getting-started" },
 * ]} />
 * ```
 */
export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm font-bold">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, index) => (
          <li key={index} className="flex items-center gap-2">
            {index > 0 && (
              <span aria-hidden="true" className="text-gray-400">
                /
              </span>
            )}
            {item.href ? (
              <Link
                className="text-primary hover:text-primary-hover transition-colors hover:underline"
                href={item.href}
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
