/**
 * Blog Post Route
 *
 * Renders individual blog posts from Contentful based on their slug.
 *
 * Route: /[locale]/blog/[slug]
 */
import type { Metadata } from "next";
import { draftMode } from "next/headers";

import {
  ContentSlugPage,
  buildContentPageMetadata,
  resolveRelatedContentFromEntryOrRecent,
} from "@/lib/contentful";
// Not re-exported from the barrel — it reads next/headers, which the barrel's
// client-reachable exports (ContentSlugPage → ComponentResolver) can't carry.
import { getTimelineFromRequest } from "@/lib/contentful/timeline";

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const { isEnabled } = await draftMode();
  const timeline = await getTimelineFromRequest();
  return buildContentPageMetadata("blogPost", slug, locale, isEnabled, {}, timeline);
}

export default async function BlogPostRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale, slug } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();
  const timeline = await getTimelineFromRequest();

  // 3. Render the content, resolving related posts (CMS-selected or recent fallback)
  return (
    <ContentSlugPage
      contentType="blogPost"
      slug={slug}
      locale={locale}
      preview={isPreview}
      timeline={timeline}
      resolveExtraProps={(ctx) =>
        resolveRelatedContentFromEntryOrRecent(ctx, "blogPost", "-fields.publishDate")
      }
    />
  );
}
