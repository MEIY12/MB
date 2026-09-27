/**
 * Disclaimer — Rendering Config
 *
 * Registers per-layoutType component mappings for the `disclaimer` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { DisclaimerMarker } from "@/components/disclaimers";
import type { TypeDisclaimerSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const disclaimerConfig: ContentTypeRenderConfig<TypeDisclaimerSkeleton> = {
  typename: "disclaimer",
  layouts: {
    "inline-block": DisclaimerMarker,
  },
};

export default disclaimerConfig;
