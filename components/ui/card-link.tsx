/**
 * Card Link Component
 *
 * A clickable card wrapper with hover effects.
 * Used for linking to content pages in lists and grids.
 */
import { Link } from "@/components/ui/link";
import { cn } from "@/lib/utils";

import { Card } from "./card";

// =============================================================================
// Types
// =============================================================================

interface CardLinkProps extends React.HTMLAttributes<HTMLAnchorElement> {
  /** Link destination */
  href: string;
  /** Card content */
  children: React.ReactNode;
  /** Additional classes for the Card */
  className?: string;
}

// =============================================================================
// Component
// =============================================================================

/**
 * A clickable card with hover effects.
 * Wraps content in a link with a bordered card that highlights on hover.
 *
 * @example
 * ```tsx
 * <CardLink href="/blog/my-post">
 *   <CardContent>
 *     <h3>My Post</h3>
 *   </CardContent>
 * </CardLink>
 * ```
 */
export function CardLink({ href, children, className, ...props }: CardLinkProps) {
  return (
    <Link
      href={href}
      className="group @container container block h-full pt-0 @lg:min-h-96"
      {...props}
    >
      <Card
        className={cn(
          "group-hover:border-primary grid h-full grid-cols-1 grid-rows-[auto_1fr] overflow-hidden border-2 shadow-none transition-colors @lg:grid-cols-2 @lg:grid-rows-1 @lg:pb-0",
          className
        )}
      >
        {children}
      </Card>
    </Link>
  );
}
