/**
 * Location — Rendering Config
 *
 * Registers per-layoutType component mappings for the `location` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import {
  Location,
  LocationCard,
  LocationEditorialCard,
  LocationGenericCard,
  LocationHero,
} from "@/components/location";
import type { TypeLocationSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const locationConfig: ContentTypeRenderConfig<TypeLocationSkeleton> = {
  typename: "location",
  layouts: {
    generic: LocationGenericCard,
    card: LocationCard,
    page: Location,
    // hero is a two-column promo band (CMS hero field + Stack)
    hero: LocationHero,
    // editorial is a 50/50 promo card (carousel + 50/50 promos)
    editorial: LocationEditorialCard,
  },
};

export default locationConfig;
