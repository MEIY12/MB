/**
 * Factoid — Rendering Config
 *
 * Registers per-layoutType component mappings for the `factoid` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { Factoid } from "@/components/factoid";
import type { TypeFactoidSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const factoidConfig: ContentTypeRenderConfig<TypeFactoidSkeleton> = {
  typename: "factoid",
  layouts: {
    generic: Factoid,
  },
};

export default factoidConfig;
