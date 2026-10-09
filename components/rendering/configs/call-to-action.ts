/**
 * Call to Action — Rendering Config
 *
 * Registers per-layoutType component mappings for the `callToAction` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import {
  CallToActionCard,
  CallToActionCardMobile,
  CallToActionEditorialCard,
  CallToActionEmbeddedBlock,
  CallToActionGenericCard,
  CallToActionHero,
} from "@/components/call-to-action";
import type { TypeCallToActionSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const callToActionConfig: ContentTypeRenderConfig<TypeCallToActionSkeleton> = {
  typename: "callToAction",
  layouts: {
    generic: CallToActionGenericCard,
    card: CallToActionCard,
    // hero is a full-width accent-themed promo band (CMS hero field + Stack)
    hero: CallToActionHero,
    // editorial is a 50/50 promo card (carousel + 50/50 promos)
    editorial: CallToActionEditorialCard,
    "embedded-block": CallToActionEmbeddedBlock,
  },
  // Only used on /mobile; anything not listed falls back to `layouts` above
  mobile: {
    card: CallToActionCardMobile,
  },
};

export default callToActionConfig;
