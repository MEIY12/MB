/**
 * Organization — Rendering Config
 *
 * Registers per-layoutType component mappings for the `organization` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import {
  OrganizationAvatar,
  OrganizationEditorialCard,
  OrganizationGenericCard,
} from "@/components/organization";
import { OrganizationCompact } from "@/components/organization/organization-compact";
import type { TypeOrganizationSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const organizationConfig: ContentTypeRenderConfig<TypeOrganizationSkeleton> = {
  typename: "organization",
  layouts: {
    // No type-specific card yet — card falls back to generic via resolveComponent
    generic: OrganizationGenericCard,
    compact: OrganizationCompact,
    // No dedicated hero component — hero aliases the editorial card for Stack
    hero: OrganizationEditorialCard,
    editorial: OrganizationEditorialCard,
    avatar: OrganizationAvatar,
  },
};

export default organizationConfig;
