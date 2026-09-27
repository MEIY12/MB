/**
 * Basic Collection — Rendering Config
 *
 * Registers per-layoutType component mappings for the `basicCollection` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { BasicCollection } from "@/components/basic-collection";
import type { TypeBasicCollectionSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const basicCollectionConfig: ContentTypeRenderConfig<TypeBasicCollectionSkeleton> = {
  typename: "basicCollection",
  layouts: {
    generic: BasicCollection,
  },
};

export default basicCollectionConfig;
