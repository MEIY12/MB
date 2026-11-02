/**
 * Media Wrapper Component
 *
 * Renders an image from a MediaWrapper entry with multiple display variants.
 * Supports focal point for controlling which part of the image is visible when cropped.
 *
 * Variants:
 * - "cover" (default): Fills container with aspect ratio preserved, uses focal point
 * - "avatar": Circular crop with fixed size, ideal for person photos
 */
import Image from "next/image";

import type { TypedEntry } from "@/components/rendering";
import { ensureHttpsUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeMediaWrapperSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

interface FocalPoint {
  x: number;
  y: number;
}

interface MediaWrapperProps extends TypedEntry<TypeMediaWrapperSkeleton> {
  /**
   * Display variant for the image.
   * - "cover": Uses image's natural aspect ratio, fills width (default)
   * - "fill": Fills parent container completely (parent must have position: relative and dimensions)
   * - "avatar": Circular crop with fixed size
   *
   * @default "cover"
   */
  variant?: "cover" | "fill" | "avatar";
  /**
   * Size in pixels for avatar variant. Ignored for cover variant.
   * @default 64
   */
  size?: number;
  /**
   * When true, disables lazy loading and sets fetchPriority="high".
   * Use for above-the-fold images that need to load immediately.
   */
  priority?: boolean;
  /**
   * The sizes attribute for responsive image loading.
   * Tells the browser how wide the image will be at different viewport sizes,
   * so it can download the appropriately sized image.
   *
   * @default "(max-width: 768px) 100vw, 50vw"
   */
  sizes?: string;
  /**
   * Additional CSS classes for the container.
   */
  className?: string;
}

// =============================================================================
// Helpers
// =============================================================================

/**
 * Parses the focal point coordinates from the Contentful field.
 * Handles both structures:
 * - Nested: { focalPoint: { x: number, y: number } }
 * - Direct: { x: number, y: number }
 */
function parseFocalPoint(value: unknown): FocalPoint | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const obj = value as Record<string, unknown>;

  // Check for nested structure: { focalPoint: { x, y } }
  if ("focalPoint" in obj && typeof obj.focalPoint === "object" && obj.focalPoint !== null) {
    const fp = obj.focalPoint as Record<string, unknown>;
    if (typeof fp.x === "number" && typeof fp.y === "number") {
      return { x: fp.x, y: fp.y };
    }
  }

  // Check for direct structure: { x, y }
  if (typeof obj.x === "number" && typeof obj.y === "number") {
    return { x: obj.x, y: obj.y };
  }

  return null;
}

/**
 * Calculates the greatest common divisor (GCD) using the Euclidean algorithm.
 */
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * Computes the simplified aspect ratio for a given width and height.
 */
function getAspectRatio(width: number, height: number): string {
  const divisor = gcd(width, height);
  const w = width / divisor;
  const h = height / divisor;
  return w === h ? `${w}` : `${w} / ${h}`;
}

/**
 * Computes the object-position based on the image dimensions and focal point.
 */
function getObjectPosition(width: number, height: number, focalPoint: FocalPoint | null): string {
  if (!focalPoint) {
    return "50% 50%";
  }

  return [(focalPoint.x / width) * 100, (focalPoint.y / height) * 100]
    .map((p) => `${p.toFixed(2).replace(/\.00$/, "")}%`)
    .join(" ");
}

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a MediaWrapper entry as an image with variant-specific styling.
 * If an image caption is present, it displays as an overlay in the bottom right corner.
 *
 * @example
 * ```tsx
 * // Cover variant (default) - uses image's natural aspect ratio
 * <ComponentResolver data={mediaWrapperEntry} />
 *
 * // Fill variant - fills parent container (parent needs position: relative and dimensions)
 * <div className="relative h-[300px]">
 *   <MediaWrapper {...mediaWrapperEntry} variant="fill" />
 * </div>
 *
 * // Avatar variant - circular crop with fixed size
 * <ComponentResolver
 *   data={mediaWrapperEntry}
 *   extraProps={{ variant: "avatar", size: 96 }}
 * />
 *
 * // With priority loading for above-the-fold images
 * <ComponentResolver data={mediaWrapperEntry} extraProps={{ priority: true }} />
 * ```
 */
export function MediaWrapper({
  fields,
  variant = "cover",
  size = 64,
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
  className,
}: MediaWrapperProps) {
  const {
    image,
    focalPoint: imageFocalPoint,
    altText: imageAltText,
    caption: imageCaption,
  } = fields;

  // Handle missing or unresolved image asset
  if (!image || !("fields" in image)) {
    return null;
  }

  const file = image.fields.file;
  if (!file) {
    return null;
  }

  // Ensure URL has protocol
  const imageUrl = ensureHttpsUrl(file.url);

  // Get image dimensions
  const width = file.details?.image?.width;
  const height = file.details?.image?.height;

  // Parse focal point and calculate styles
  const focalPoint = parseFocalPoint(imageFocalPoint);
  const objectPosition = width && height ? getObjectPosition(width, height, focalPoint) : "50% 50%";

  // Avatar variant: circular crop with fixed size
  // Note: No caption overlay for avatar variant
  if (variant === "avatar") {
    return (
      <div
        className={cn("relative shrink-0 overflow-hidden rounded-full", className)}
        style={{ width: size, height: size }}
        data-component="media-wrapper"
        data-variant="avatar"
      >
        <Image
          src={imageUrl}
          alt={imageAltText ?? ""}
          fill
          className="object-cover"
          style={{ objectPosition }}
          priority={priority}
          fetchPriority={priority ? "high" : undefined}
        />
      </div>
    );
  }

  // Caption overlay element (reused across variants)
  const captionOverlay = imageCaption && (
    <span className="absolute right-0 bottom-0 max-w-[50%] bg-white/80 px-2 py-1 text-sm text-black">
      {imageCaption}
    </span>
  );

  // Fill variant: fills parent container completely (no wrapper div)
  // Note: Caption requires parent to have position: relative
  if (variant === "fill") {
    return (
      <>
        <Image
          src={imageUrl}
          alt={imageAltText ?? ""}
          fill
          sizes={sizes}
          className={cn("object-cover", className)}
          style={{ objectPosition }}
          priority={priority}
          fetchPriority={priority ? "high" : undefined}
        />
        {captionOverlay}
      </>
    );
  }

  // Cover variant (default): fills container with aspect ratio
  const aspectRatio = width && height ? getAspectRatio(width, height) : undefined;

  return (
    <div
      className={cn("relative w-full overflow-hidden", className)}
      style={{ aspectRatio }}
      data-component="media-wrapper"
      data-variant="cover"
    >
      <Image
        src={imageUrl}
        alt={imageAltText ?? ""}
        fill
        sizes={sizes}
        className="object-cover"
        style={{ objectPosition }}
        priority={priority}
        fetchPriority={priority ? "high" : undefined}
      />
      {captionOverlay}
    </div>
  );
}
