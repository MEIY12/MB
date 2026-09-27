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

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const { isEnabled } = await draftMode();
  return buildContentPageMetadata("blogPost", slug, locale, isEnabled);
}

export default async function BlogPostRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale, slug } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();

  // 3. Render the content, resolving related posts (CMS-selected or recent fallback)
  return (
    <ContentSlugPage
      contentType="blogPost"
      slug={slug}
      locale={locale}
      preview={isPreview}
      resolveExtraProps={(ctx) =>
        resolveRelatedContentFromEntryOrRecent(ctx, "blogPost", "-fields.publishDate")
      }
    />
  );
}
