/**
 * Person Route
 *
 * Renders individual person profiles from Contentful based on their slug.
 *
 * Route: /[locale]/person/[slug]
 */
import type { Metadata } from "next";
import { draftMode } from "next/headers";

import { ContentSlugPage, buildContentPageMetadata, getBlogPostsByAuthor } from "@/lib/contentful";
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
  return buildContentPageMetadata("person", slug, locale, isEnabled, {}, timeline);
}

export default async function PersonRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale, slug } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();
  const timeline = await getTimelineFromRequest();

  // 3. Render the content, resolving related blog posts authored by this person
  return (
    <ContentSlugPage
      contentType="person"
      slug={slug}
      locale={locale}
      preview={isPreview}
      timeline={timeline}
      resolveExtraProps={async ({ data, locale, preview }) => {
        const relatedContent = await getBlogPostsByAuthor({
          authorId: data.sys.id,
          locale,
          preview,
        });

        return { relatedContent };
      }}
    />
  );
}
