/**
 * Media Wrapper — Rendering Config
 *
 * Registers per-layoutType component mappings for the `mediaWrapper` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import { MediaWrapper } from "@/components/media-wrapper";
import type { TypeMediaWrapperSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const mediaWrapperConfig: ContentTypeRenderConfig<TypeMediaWrapperSkeleton> = {
  typename: "mediaWrapper",
  layouts: {
    generic: MediaWrapper,
  },
};

export default mediaWrapperConfig;
