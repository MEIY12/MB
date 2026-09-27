/**
 * Unique Page — Rendering Config
 *
 * Registers per-layoutType component mappings for the `uniquePage` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { UniquePage, UniquePageGenericCard } from "@/components/unique-page";
import type { TypeUniquePageSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const uniquePageConfig: ContentTypeRenderConfig<TypeUniquePageSkeleton> = {
  typename: "uniquePage",
  layouts: {
    generic: UniquePageGenericCard,
    page: UniquePage,
  },
};

export default uniquePageConfig;
