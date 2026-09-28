/**
 * Event Route
 *
 * Renders individual events from Contentful based on their slug.
 *
 * Route: /[locale]/events/[slug]
 */
import type { Metadata } from "next";
import { draftMode } from "next/headers";

import {
  ContentSlugPage,
  buildContentPageMetadata,
  getRecentEntriesByContentType,
  isContentfulEntry,
} from "@/lib/contentful";
// Not re-exported from the barrel — it reads next/headers, which the barrel's
// client-reachable exports (ContentSlugPage → ComponentResolver) can't carry.
import { getTimelineFromRequest } from "@/lib/contentful/timeline";
import { reverseGeocode } from "@/lib/geocoding";
import type { TypeEvent, TypeLocation, TypeSeo } from "@/types/contentful";

type ResolvedEvent = TypeEvent<undefined, string> & {
  fields: { seoMetadata?: TypeSeo<undefined, string> };
};

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const { isEnabled } = await draftMode();
  const timeline = await getTimelineFromRequest();
  return buildContentPageMetadata("event", slug, locale, isEnabled, {}, timeline);
}

export default async function EventRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale, slug } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();
  const timeline = await getTimelineFromRequest();

  // 3. Render the content, prefetching upcoming events and reverse-geocoding the event location
  return (
    <ContentSlugPage
      contentType="event"
      slug={slug}
      locale={locale}
      preview={isPreview}
      timeline={timeline}
      prefetchExtraProps={({ slug, locale, preview }) =>
        getRecentEntriesByContentType({
          contentType: "event",
          limit: 3,
          locale,
          preview,
          excludeSlug: slug,
          orderBy: "fields.eventStart",
          filters: {
            "fields.eventStart[gte]": new Date().toISOString(),
          },
        }).then((relatedContent) => ({ relatedContent }))
      }
      resolveExtraProps={async ({ data, prefetched }) => {
        const eventData = data as ResolvedEvent;
        // eventLocation is Location entry links — geocode the primary location's address field
        const primaryLocation = eventData.fields.eventLocation?.find(isContentfulEntry) as
          TypeLocation<undefined, string> | undefined;
        const coords = primaryLocation?.fields.address;
        const address = coords ? await reverseGeocode(coords.lat, coords.lon) : null;

        return { ...prefetched, address };
      }}
    />
  );
}
