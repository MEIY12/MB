/**
 * Dynamic Collection — Rendering Config
 *
 * Registers per-layoutType component mappings for the `dynamicCollection` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { DynamicCollection } from "@/components/dynamic-collection";
import type { TypeDynamicCollectionSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const dynamicCollectionConfig: ContentTypeRenderConfig<TypeDynamicCollectionSkeleton> = {
  typename: "dynamicCollection",
  layouts: {
    generic: DynamicCollection,
  },
};

export default dynamicCollectionConfig;
