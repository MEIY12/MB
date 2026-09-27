/**
 * Case Study — Rendering Config
 *
 * Registers per-layoutType component mappings for the `caseStudy` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import {
  CaseStudy,
  CaseStudyCard,
  CaseStudyEditorialCard,
  CaseStudyGenericCard,
  CaseStudyHero,
} from "@/components/case-study";
import type { TypeCaseStudySkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const caseStudyConfig: ContentTypeRenderConfig<TypeCaseStudySkeleton> = {
  typename: "caseStudy",
  layouts: {
    generic: CaseStudyGenericCard,
    card: CaseStudyCard,
    page: CaseStudy,
    // hero is a two-column promo band (CMS hero field + Stack)
    hero: CaseStudyHero,
    // editorial is a 50/50 promo card (carousel + 50/50 promos)
    editorial: CaseStudyEditorialCard,
  },
};

export default caseStudyConfig;
