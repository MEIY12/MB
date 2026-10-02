/**
 * Quote Component
 *
 * Renders a quote entry as a centered testimonial with avatar and attribution.
 * Used for displaying customer testimonials and pull quotes.
 */
import { usePreviewProps } from "@/components/preview";
import {
  ComponentResolver,
  type TypedEntry,
  type WithClassName,
  isContentfulEntry,
} from "@/components/rendering";
import { findFirstPersonAttribution, getContentType } from "@/lib/contentful";
import { cn, stripQuotes } from "@/lib/utils";
import type { TypeQuoteSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type QuoteProps = WithClassName<TypedEntry<TypeQuoteSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Quote as a centered testimonial.
 *
 * Structure:
 * - Avatar at the top (circular, centered)
 * - Quote text centered
 * - Person name (bold, centered)
 * - Person role (centered)
 * - Company name (centered)
 *
 * @example
 * ```tsx
 * <ComponentResolver data={quoteEntry} />
 * ```
 */
export function Quote({ sys, fields, className }: QuoteProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { quote, attribution } = fields;

  const hasAttribution = attribution && attribution.length > 0;
  const firstPerson = findFirstPersonAttribution(attribution);

  return (
    <figure
      className={cn(
        "not-prose border-border mx-auto max-w-3xl border-y py-12 text-center",
        className
      )}
      data-component="quote"
      data-variant="default"
    >
      {/* Avatar */}
      {firstPerson && (
        <div className="mb-8 flex justify-center">
          <ComponentResolver
            data={firstPerson}
            layoutType="avatar"
            extraProps={{ size: 80, variant: "circle" }}
          />
        </div>
      )}

      {/* Quote text */}
      <blockquote className="mb-8">
        <p className="text-xl leading-relaxed italic md:text-2xl" {...getProps("quote")}>
          &ldquo;{stripQuotes(quote)}&rdquo;
        </p>
      </blockquote>

      {/* Attribution */}
      {hasAttribution && (
        <figcaption className="mx-auto flex max-w-[200px] flex-col items-center space-y-2">
          {attribution.map((attr) => (
            <ComponentResolver
              key={attr.sys.id}
              data={attr}
              layoutType={
                isContentfulEntry(attr) && getContentType(attr) === "organization"
                  ? "avatar"
                  : "compact"
              }
            />
          ))}
        </figcaption>
      )}
    </figure>
  );
}
