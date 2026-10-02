/**
 * Banner — Rendering Config
 *
 * Registers per-layoutType component mappings for the `banner` content type.
 * Banner is designed for `hero` fields (uniquePage, contentHub), but it is
 * registered as `generic` so that any other layoutType falls back to it
 * (the registry resolves `mapping[layout] ?? mapping.generic`). Hero fields
 * request `hero`, hit the same fallback, and render `BannerHero`.
 */
import { BannerHero } from "@/components/banner";
import type { TypeBannerSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const bannerConfig: ContentTypeRenderConfig<TypeBannerSkeleton> = {
  typename: "banner",
  layouts: {
    generic: BannerHero,
  },
};

export default bannerConfig;
