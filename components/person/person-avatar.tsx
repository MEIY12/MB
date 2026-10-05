/**
 * Person Avatar Component
 *
 * Renders just the avatar image for a person.
 * Used in author bylines and lists where only the photo is needed.
 */
import { MediaWrapper } from "@/components/media-wrapper";
import { usePreviewProps } from "@/components/preview";
import type { TypedEntry, WithClassName } from "@/components/rendering";
import { isContentfulEntry } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypePersonSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type PersonAvatarProps = WithClassName<TypedEntry<TypePersonSkeleton>> & {
  /** Size of the avatar in pixels. Only used for "circle" variant. Defaults to 64. */
  size?: number;
  /** Variant style: "full" (default) fills container, "circle" for circular crop with fixed size. */
  variant?: "full" | "circle";
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Person's avatar image.
 *
 * @example
 * ```tsx
 * // Full image filling container (default)
 * <ComponentResolver data={personEntry} layoutType="avatar" />
 *
 * // Circular avatar with fixed size
 * <ComponentResolver data={personEntry} layoutType="avatar" extraProps={{ variant: "circle", size: 64 }} />
 * ```
 */
export function PersonAvatar({
  sys,
  fields,
  size = 64,
  variant = "full",
  className,
}: PersonAvatarProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { avatar } = fields;

  // Check if avatar is a resolved MediaWrapper entry
  if (!avatar || !isContentfulEntry(avatar)) {
    return null;
  }

  if (variant === "circle") {
    return (
      <MediaWrapper
        {...avatar}
        variant="avatar"
        size={size}
        className={cn("border-border border-2", className)}
      />
    );
  }

  return (
    <div
      className={cn("relative h-full w-full overflow-hidden", className)}
      data-component="person"
      data-variant="avatar"
      {...getProps("avatar")}
    >
      <MediaWrapper {...avatar} variant="fill" />
    </div>
  );
}
