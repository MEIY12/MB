/**
 * Quote — Rendering Config
 *
 * Registers per-layoutType component mappings for the `quote` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { Quote, QuoteEditorial } from "@/components/quote";
import type { TypeQuoteSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const quoteConfig: ContentTypeRenderConfig<TypeQuoteSkeleton> = {
  typename: "quote",
  layouts: {
    generic: Quote,
    // hero is a two-column promo band (CMS hero field + Stack)
    hero: QuoteEditorial,
    editorial: QuoteEditorial,
  },
};

export default quoteConfig;
