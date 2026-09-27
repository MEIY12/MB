/**
 * Content Hub — Rendering Config
 *
 * Registers per-layoutType component mappings for the `contentHub` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import {
  ContentHub,
  ContentHubEditorialCard,
  ContentHubGenericCard,
} from "@/components/content-hub";
import type { TypeContentHubSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const contentHubConfig: ContentTypeRenderConfig<TypeContentHubSkeleton> = {
  typename: "contentHub",
  layouts: {
    generic: ContentHubGenericCard,
    page: ContentHub,
    // editorial is a 50/50 promo card (carousel + 50/50 promos)
    editorial: ContentHubEditorialCard,
  },
};

export default contentHubConfig;
