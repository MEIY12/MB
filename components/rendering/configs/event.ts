/**
 * Event — Rendering Config
 *
 * Registers per-layoutType component mappings for the `event` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import {
  Event,
  EventCard,
  EventEditorialAccordion,
  EventEditorialCard,
  EventGenericCard,
  EventHero,
  EventPanel,
} from "@/components/event";
import type { TypeEventSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const eventConfig: ContentTypeRenderConfig<TypeEventSkeleton> = {
  typename: "event",
  layouts: {
    generic: EventGenericCard,
    card: EventCard,
    page: Event,
    // hero is a two-column promo band (CMS hero field + Stack)
    hero: EventHero,
    // editorial is a 50/50 promo card (carousel + 50/50 promos)
    editorial: EventEditorialCard,
    accordion: EventEditorialAccordion,
    panel: EventPanel,
  },
};

export default eventConfig;
