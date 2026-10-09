/**
 * Call to Action Hero Component
 *
 * Embedded CMS hero-field promo (`layoutType="hero"`).
 * Used in unique-page / content-hub hero fields and curated Stack layouts.
 * Distinct from the type-specific `card`/`editorial` variants — full-width,
 * larger type, centered content over/with an accent-colored background.
 */
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { getBackgroundTheme } from "@/lib/color";
import { extractClickThroughButtons, extractMediaAccentColor } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeCallToActionSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type CallToActionHeroProps = WithClassName<TypedEntry<TypeCallToActionSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a CallToAction as a full-width hero promo band (image + title/body/CTA).
 *
 * Structure:
 * - Left side: heading, body text, and click-through buttons
 * - Right side: editorial thumbnail image
 *
 * @example
 * ```tsx
 * <ComponentResolver data={callToActionEntry} layoutType="hero" />
 * ```
 */
export function CallToActionHero({ sys, fields, className }: CallToActionHeroProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { heading, body, editorialThumbnail, link } = fields;
  const buttons = extractClickThroughButtons(link);

  const accentColorHex = extractMediaAccentColor(editorialThumbnail);
  const themeClass = getBackgroundTheme(accentColorHex);

  return (
    <div
      className={cn(
        "group relative flex h-full min-h-[200px] flex-col bg-gray-100 md:min-h-[400px]",
        themeClass,
        className
      )}
      style={accentColorHex ? { backgroundColor: accentColorHex } : undefined}
      data-component="call-to-action"
      data-variant="hero"
    >
      <div className="relative z-10 container grid min-h-0 flex-1 grid-rows-1 items-center gap-8 px-4 py-12 md:grid-cols-2 md:gap-32 md:py-24">
        <div className="flex flex-col justify-center">
          {heading && (
            <h1
              className="mb-6 text-4xl leading-tight font-bold group-[.dark]:text-white md:text-5xl"
              {...getProps("heading")}
            >
              {heading}
            </h1>
          )}
          {body && (
            <div className="mb-8">
              <ContentfulRichText document={body} {...getProps("body")} />
            </div>
          )}
          {buttons.length > 0 && (
            <div className="flex flex-wrap gap-4">
              {buttons.map((button, index) => (
                <Button key={button.id} variant={index === 0 ? "default" : "outline"} asChild>
                  <Link href={button.href}>{button.label}</Link>
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>

      {editorialThumbnail && (
        <div
          className="z-0 **:h-full md:absolute md:top-0 md:right-0 md:h-full md:w-1/2"
          {...getProps("editorialThumbnail")}
        >
          <ComponentResolver data={editorialThumbnail} extraProps={{ priority: true }} />
        </div>
      )}
    </div>
  );
}
