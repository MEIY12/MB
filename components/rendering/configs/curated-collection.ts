/**
 * Curated Collection — Rendering Config
 *
 * Registers per-layoutType component mappings for the `curatedCollection` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { CuratedCollection } from "@/components/curated-collection";
import type { TypeCuratedCollectionSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const curatedCollectionConfig: ContentTypeRenderConfig<TypeCuratedCollectionSkeleton> = {
  typename: "curatedCollection",
  layouts: {
    generic: CuratedCollection,
  },
};

export default curatedCollectionConfig;
