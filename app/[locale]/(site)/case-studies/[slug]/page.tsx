/**
 * Case Study Route
 *
 * Renders individual case studies from Contentful based on their slug.
 *
 * Route: /[locale]/case-studies/[slug]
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
  return buildContentPageMetadata("caseStudy", slug, locale, isEnabled);
}

export default async function CaseStudyRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale, slug } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();

  // 3. Render the content, resolving related case studies (CMS-selected or recent fallback)
  return (
    <ContentSlugPage
      contentType="caseStudy"
      slug={slug}
      locale={locale}
      preview={isPreview}
      resolveExtraProps={(ctx) => resolveRelatedContentFromEntryOrRecent(ctx, "caseStudy")}
    />
  );
}
