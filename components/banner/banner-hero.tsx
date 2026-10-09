/**
 * Banner Hero Component
 *
 * Full-width hero band (`layoutType="hero"`) for unique-page / content-hub
 * `hero` fields. Content (heading, body, buttons) can be placed in any of nine
 * positions, and media can sit behind the content or fill the left/right half.
 *
 * Every CMS value is resolved through a lookup map with a safe fallback, so a
 * renamed or missing dropdown option degrades to the default instead of
 * breaking the layout. `contentPosition` values are written by the Theme
 * Config app and must match the keys in `CONTENT_POSITION_CLASSES` exactly.
 */
import { usePreviewProps } from "@/components/preview";
import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { getBackgroundTheme } from "@/lib/color";
import { extractClickThroughButtons, extractMediaAccentColor } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeBannerSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type BannerHeroProps = WithClassName<TypedEntry<TypeBannerSkeleton>>;

// =============================================================================
// Lookup maps
// =============================================================================

/**
 * Content position → Tailwind classes.
 * - `flex`: places the content block inside the banner (justify = horizontal, items = vertical)
 * - `text`: text alignment inside the block
 * - `align`: cross-axis alignment of the heading/body/buttons stack
 */
const CONTENT_POSITION_CLASSES = {
  "top-left": { flex: "justify-start items-start", text: "text-left", align: "items-start" },
  "top-center": { flex: "justify-center items-start", text: "text-center", align: "items-center" },
  "top-right": { flex: "justify-end items-start", text: "text-right", align: "items-end" },
  "middle-left": { flex: "justify-start items-center", text: "text-left", align: "items-start" },
  "middle-center": {
    flex: "justify-center items-center",
    text: "text-center",
    align: "items-center",
  },
  "middle-right": { flex: "justify-end items-center", text: "text-right", align: "items-end" },
  "bottom-left": { flex: "justify-start items-end", text: "text-left", align: "items-start" },
  "bottom-center": { flex: "justify-center items-end", text: "text-center", align: "items-center" },
  "bottom-right": { flex: "justify-end items-end", text: "text-right", align: "items-end" },
} as const;

/** Banner height by `size`. */
const SIZE_HEIGHT_CLASSES = {
  Small: "min-h-[200px]",
  Medium: "min-h-[500px]",
  Large: "min-h-[800px]",
  "Full Height": "min-h-screen",
} as const;

/** Background styling by `theme`. `Inherit` is handled separately (media accent color). */
const THEME_CLASSES = {
  Default: "bg-background text-foreground",
  Subtle: "bg-muted text-foreground",
  Emphasized: "bg-primary text-primary-foreground",
  Inherit: "bg-gray-100",
} as const;

/**
 * Media placement by `mediaPosition`.
 * - `media`: wrapper classes for the media layer
 * - `content`: extra classes for the content layer (half layouts keep text off the media)
 */
const MEDIA_POSITION_CLASSES = {
  Background: {
    media: "absolute inset-0 z-0 **:h-full",
    content: "",
  },
  "Left Half": {
    media:
      "relative aspect-video md:absolute md:inset-y-0 md:left-0 md:aspect-auto md:w-1/2 **:h-full",
    content: "md:ml-[50%] md:w-1/2",
  },
  "Right Half": {
    media:
      "relative aspect-video md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-1/2 **:h-full",
    content: "md:mr-[50%] md:w-1/2",
  },
} as const;

/** Picks a map entry by CMS value, falling back to `fallback` for unknown/missing values. */
function pick<T extends Record<string, unknown>>(
  map: T,
  key: string | undefined,
  fallback: keyof T
) {
  return map[(key && key in map ? key : fallback) as keyof T];
}

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Banner as a full-width hero band.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={bannerEntry} layoutType="hero" />
 * ```
 */
export function BannerHero({ sys, fields, className }: BannerHeroProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { heading, body, media, link, theme, contentPosition, mediaPosition, size } = fields;
  const buttons = extractClickThroughButtons(link);

  const contentPositionClasses = pick(CONTENT_POSITION_CLASSES, contentPosition, "middle-center");
  const mediaPositionClasses = pick(MEDIA_POSITION_CLASSES, mediaPosition, "Background");

  // `Inherit` takes its background from the media's accent color, like the CTA hero.
  const accentColorHex = theme === "Inherit" ? extractMediaAccentColor(media) : undefined;
  const accentTheme = getBackgroundTheme(accentColorHex);

  // Text sits on top of the media in Background layout, so default to light text there.
  const isBackground = (mediaPosition ?? "Background") === "Background";

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden",
        pick(SIZE_HEIGHT_CLASSES, size, "Medium"),
        pick(THEME_CLASSES, theme, "Default"),
        accentTheme,
        className
      )}
      style={accentColorHex ? { backgroundColor: accentColorHex } : undefined}
      data-component="banner"
      data-variant="hero"
    >
      {media && (
        <div className={mediaPositionClasses.media} {...getProps("media")}>
          <ComponentResolver data={media} extraProps={{ priority: true }} />
        </div>
      )}

      <div
        className={cn(
          "relative z-10 flex flex-1 px-4 py-12 md:px-8 md:py-24",
          contentPositionClasses.flex,
          mediaPositionClasses.content
        )}
      >
        <div
          className={cn(
            "flex max-w-2xl flex-col gap-6",
            contentPositionClasses.text,
            contentPositionClasses.align,
            isBackground && media && "text-white"
          )}
        >
          {heading && (
            <h1
              className="text-4xl leading-tight font-bold group-[.dark]:text-white md:text-6xl"
              {...getProps("heading")}
            >
              {heading}
            </h1>
          )}
          {body && <ContentfulRichText document={body} {...getProps("body")} />}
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
    </div>
  );
}
