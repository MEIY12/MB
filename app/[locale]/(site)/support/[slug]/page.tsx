/**
 * Support Article Route
 *
 * Renders individual support articles from Contentful based on their slug.
 *
 * Route: /[locale]/support/[slug]
 */
import type { Metadata } from "next";
import { draftMode } from "next/headers";

import { ContentSlugPage, buildContentPageMetadata } from "@/lib/contentful";

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const { isEnabled } = await draftMode();
  return buildContentPageMetadata("supportArticle", slug, locale, isEnabled);
}

export default async function SupportArticleRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale, slug } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();

  // 3. Render the content
  return (
    <ContentSlugPage contentType="supportArticle" slug={slug} locale={locale} preview={isPreview} />
  );
}
