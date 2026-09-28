/**
 * Content Slug Page Helper
 *
 * Shared server component for dedicated `/[locale]/{type}/[slug]` routes.
 * Encapsulates the repeated fetch → disclaimers → ComponentResolver pattern
 * so individual route files stay thin while numbered steps remain documented here.
 */
import { notFound } from "next/navigation";

import { Disclaimers, DisclaimersProvider } from "@/components/disclaimers";
// Don't import from `@/components/rendering` here — that barrel also loads the
// component registry (every content type's React component). Import
// ComponentResolver from its own file so we only pull in what this page needs.
import { ComponentResolver } from "@/components/rendering/component-resolver";
import type { TypedEntry } from "@/components/rendering/types";
import type { TypeDisclaimerSkeleton } from "@/types/contentful/TypeDisclaimer";

import { getContentBySlug, getRecentEntriesByContentType } from "./queries";
import type { ContentfulEntry } from "./types";
import { findEntriesByContentType } from "./utils";

// =============================================================================
// Types
// =============================================================================

/** Context passed to route-specific extra prop resolvers after the entry loads. */
export type ContentSlugPageContext = {
  data: ContentfulEntry;
  slug: string;
  locale: string;
  preview: boolean;
  /** Contentful Timeline preview token for a scheduled Release, if present. */
  timeline?: string;
};

/** Params available before the primary slug fetch completes. */
export type ContentSlugPagePrefetchContext = Pick<
  ContentSlugPageContext,
  "slug" | "locale" | "preview" | "timeline"
>;

export type ContentSlugPageOptions = {
  contentType: string;
  slug: string;
  locale: string;
  preview: boolean;
  /** Contentful Timeline preview token for a scheduled Release, if present. */
  timeline?: string;
  /**
   * Optional fetch that runs in parallel with the slug lookup.
   * Use when extra data does not depend on the entry body (e.g. upcoming events list).
   */
  prefetchExtraProps?: (
    ctx: ContentSlugPagePrefetchContext
  ) => Promise<Record<string, unknown>> | Record<string, unknown>;
  /** Optional resolver after the entry loads; receives any prefetched props. */
  resolveExtraProps?: (
    ctx: ContentSlugPageContext & { prefetched: Record<string, unknown> }
  ) => Promise<Record<string, unknown>> | Record<string, unknown>;
};

// =============================================================================
// Related Content Helpers
// =============================================================================

/**
 * Uses the entry's `relatedContent` field when populated; otherwise fetches
 * recent entries of the same type (blog posts, case studies).
 */
export async function resolveRelatedContentFromEntryOrRecent(
  ctx: ContentSlugPageContext,
  contentType: string,
  orderBy?: string
): Promise<{ relatedContent: unknown }> {
  const { data, slug, locale, preview } = ctx;
  const fields = data.fields as { relatedContent?: unknown };

  const hasRelatedContent =
    fields.relatedContent &&
    Array.isArray(fields.relatedContent) &&
    fields.relatedContent.length > 0;

  const relatedContent = hasRelatedContent
    ? fields.relatedContent
    : await getRecentEntriesByContentType({
        contentType,
        limit: 3,
        locale,
        preview,
        excludeSlug: slug,
        ...(orderBy ? { orderBy } : {}),
      });

  return { relatedContent };
}

// =============================================================================
// Page Component
// =============================================================================

/**
 * Renders a content-type slug page with disclaimers and ComponentResolver.
 *
 * Steps:
 * 1. Fetch entry by content type + slug
 * 2. notFound() when missing
 * 3. Resolve optional extra props (related content, address, etc.)
 * 4. Extract disclaimer entries from nested data
 * 5. Render ComponentResolver inside DisclaimersProvider
 */
export async function ContentSlugPage({
  contentType,
  slug,
  locale,
  preview,
  timeline,
  prefetchExtraProps,
  resolveExtraProps,
}: ContentSlugPageOptions) {
  const prefetchContext: ContentSlugPagePrefetchContext = { slug, locale, preview, timeline };

  // 1. Fetch the content entry and any prefetched props in parallel
  const [data, prefetched] = await Promise.all([
    getContentBySlug(contentType, slug, locale, preview, timeline),
    prefetchExtraProps ? Promise.resolve(prefetchExtraProps(prefetchContext)) : Promise.resolve({}),
  ]);

  // 2. Return 404 when no entry matches
  if (!data) {
    notFound();
  }

  const ctx: ContentSlugPageContext = { data, slug, locale, preview, timeline };

  // 3. Resolve route-specific extra props when provided
  const resolved = resolveExtraProps ? await resolveExtraProps({ ...ctx, prefetched }) : prefetched;
  const extraProps = { ...prefetched, ...resolved };

  // 4. Find disclaimer entries in nested data, in document order
  const disclaimers = findEntriesByContentType(
    data,
    "disclaimer"
  ) as TypedEntry<TypeDisclaimerSkeleton>[];

  // 5. Render through ComponentResolver with disclaimer markers
  return (
    <DisclaimersProvider disclaimers={disclaimers}>
      <ComponentResolver data={data} layoutType="page" extraProps={extraProps} />
      <Disclaimers />
    </DisclaimersProvider>
  );
}
