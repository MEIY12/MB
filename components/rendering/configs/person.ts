/**
 * Person — Rendering Config
 *
 * Registers per-layoutType component mappings for the `person` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import {
  Person,
  PersonAvatar,
  PersonCard,
  PersonCompact,
  PersonEditorialCard,
  PersonGenericCard,
  PersonHero,
} from "@/components/person";
import type { TypePersonSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const personConfig: ContentTypeRenderConfig<TypePersonSkeleton> = {
  typename: "person",
  layouts: {
    generic: PersonGenericCard,
    card: PersonCard,
    compact: PersonCompact,
    // hero is a two-column promo band (CMS hero field + Stack)
    hero: PersonHero,
    // editorial is a 50/50 promo card (carousel + 50/50 promos)
    editorial: PersonEditorialCard,
    page: Person,
    avatar: PersonAvatar,
  },
};

export default personConfig;
