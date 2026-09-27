/**
 * Support Article — Rendering Config
 *
 * Registers per-layoutType component mappings for the `supportArticle` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import {
  SupportArticle,
  SupportArticleAccordion,
  SupportArticleGenericCard,
  SupportArticlePanel,
} from "@/components/support-article";
import type { TypeSupportArticleSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const supportArticleConfig: ContentTypeRenderConfig<TypeSupportArticleSkeleton> = {
  typename: "supportArticle",
  layouts: {
    // No type-specific card yet — card falls back to generic via resolveComponent
    generic: SupportArticleGenericCard,
    page: SupportArticle,
    accordion: SupportArticleAccordion,
    panel: SupportArticlePanel,
  },
};

export default supportArticleConfig;
