/**
 * Collection — Rendering Config
 *
 * Registers per-layoutType component mappings for the `collection` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { Collection } from "@/components/collection";
import type { TypeCollectionSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const collectionConfig: ContentTypeRenderConfig<TypeCollectionSkeleton> = {
  typename: "collection",
  layouts: {
    generic: Collection,
  },
};

export default collectionConfig;
