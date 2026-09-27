/**
 * FAQ Item — Rendering Config
 *
 * Registers per-layoutType component mappings for the `faqItem` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { FaqItem, FaqItemAccordion } from "@/components/faq-item";
import type { TypeFaqItemSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const faqItemConfig: ContentTypeRenderConfig<TypeFaqItemSkeleton> = {
  typename: "faqItem",
  layouts: {
    generic: FaqItem,
    accordion: FaqItemAccordion,
  },
};

export default faqItemConfig;
