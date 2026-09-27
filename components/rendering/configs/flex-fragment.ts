/**
 * Flex Fragment — Rendering Config
 *
 * Registers per-layoutType component mappings for the `flexFragment` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { FlexFragment, FlexFragmentAccordion, FlexFragmentPanel } from "@/components/flex-fragment";
import type { TypeFlexFragmentSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const flexFragmentConfig: ContentTypeRenderConfig<TypeFlexFragmentSkeleton> = {
  typename: "flexFragment",
  layouts: {
    generic: FlexFragment,
    accordion: FlexFragmentAccordion,
    panel: FlexFragmentPanel,
  },
};

export default flexFragmentConfig;
