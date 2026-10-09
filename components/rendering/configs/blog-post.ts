/**
 * Blog Post — Rendering Config
 *
 * Registers per-layoutType component mappings for the `blogPost` content type.
 * See `AGENTS.md` for the page ladder (page / generic / card / hero / editorial).
 */
import {
  BlogPost,
  BlogPostCard,
  BlogPostCardMobile,
  BlogPostEditorialCard,
  BlogPostGenericCard,
  BlogPostHero,
} from "@/components/blog-post";
import type { TypeBlogPostSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const blogPostConfig: ContentTypeRenderConfig<TypeBlogPostSkeleton> = {
  typename: "blogPost",
  layouts: {
    // Uniform card tile (layoutType generic) for mixed grids / hubs
    generic: BlogPostGenericCard,
    // Type-specific card
    card: BlogPostCard,
    page: BlogPost,
    // hero is a two-column promo band (CMS hero field + Stack)
    hero: BlogPostHero,
    // editorial is a 50/50 promo card (carousel + 50/50 promos)
    editorial: BlogPostEditorialCard,
  },
  // Only used on /mobile; anything not listed falls back to `layouts` above
  mobile: {
    card: BlogPostCardMobile,
  },
};

export default blogPostConfig;
