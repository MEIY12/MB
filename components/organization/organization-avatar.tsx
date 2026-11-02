/**
 * Organization Avatar Component
 *
 * Renders the organization logo for avatar-style contexts.
 * Uses next/image for optimized image loading.
 * Used in editorial cards where a visual representation is needed.
 */
import Image from "next/image";

import { usePreviewProps } from "@/components/preview";
import { type TypedEntry, type WithClassName } from "@/components/rendering";
import { cn } from "@/lib/utils";
import type { TypeOrganizationSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type OrganizationAvatarProps = WithClassName<TypedEntry<TypeOrganizationSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders an Organization logo centered in a container.
 * Designed for editorial card contexts where a visual is needed.
 *
 * @example
 * ```tsx
 * <ComponentResolver data={organizationEntry} layoutType="avatar" />
 * ```
 */
export function OrganizationAvatar({ sys, fields, className }: OrganizationAvatarProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { name, logo } = fields;

  // If no logo, show nothing (container will be empty)
  if (!logo || !("fields" in logo)) {
    return <span>{name}</span>;
  }

  const logoUrl = logo.fields.file?.url;
  const logoWidth = logo.fields.file?.details?.image?.width ?? 200;
  const logoHeight = logo.fields.file?.details?.image?.height ?? 200;

  if (!logoUrl) {
    return <span>{name}</span>;
  }

  const fullUrl = `https:${logoUrl}`;

  return (
    <div
      className={cn("flex h-full w-full items-center justify-center", className)}
      data-component="organization"
      data-variant="avatar"
      {...getProps("logo")}
    >
      <Image
        src={fullUrl}
        alt={name ?? ""}
        width={logoWidth}
        height={logoHeight}
        className="max-h-full max-w-full object-contain"
        unoptimized={logoUrl.endsWith(".svg")}
      />
    </div>
  );
}
