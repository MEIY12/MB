/**
 * Quote Editorial Component
 *
 * Renders a quote entry as a 50/50 image + quote band (image, quote, attribution).
 * Used for editorial quote sections and hero slots.
 */
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Card, CardContent, CardThumbnail } from "@/components/ui/card";
import { findFirstOrganizationAttribution, findFirstPersonAttribution } from "@/lib/contentful";
import { cn, stripQuotes } from "@/lib/utils";
import type {
  TypeOrganizationSkeleton,
  TypePersonSkeleton,
  TypeQuoteSkeleton,
} from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type QuoteEditorialProps = WithClassName<TypedEntry<TypeQuoteSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Quote as a full 50/50 editorial band (image, quote, attribution).
 *
 * @example
 * ```tsx
 * <ComponentResolver data={quoteEntry} layoutType="editorial" />
 * ```
 */
export function QuoteEditorial({ sys, fields, className }: QuoteEditorialProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { quote, attribution } = fields;

  const person = findFirstPersonAttribution(attribution) as
    TypedEntry<TypePersonSkeleton> | undefined;
  const organization = findFirstOrganizationAttribution(attribution) as
    TypedEntry<TypeOrganizationSkeleton> | undefined;

  // Prefer the person's photo/name, fall back to the organization's logo/name.
  const imageEntry = person ?? organization;
  const captionEntry = person ?? organization;

  return (
    <div className="@container container">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="quote"
        data-variant="editorial"
      >
        {imageEntry && (
          <CardThumbnail>
            <ComponentResolver data={imageEntry} layoutType="avatar" />
          </CardThumbnail>
        )}
        <CardContent className="flex flex-col justify-center gap-6 py-12">
          <blockquote>
            <p
              className="text-2xl leading-relaxed font-medium italic md:text-3xl"
              {...getProps("quote")}
            >
              &ldquo;{stripQuotes(quote)}&rdquo;
            </p>
          </blockquote>
          {captionEntry && (
            <figcaption>
              <ComponentResolver data={captionEntry} layoutType="compact" />
            </figcaption>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
