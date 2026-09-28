/**
 * Location Route
 *
 * Renders individual locations from Contentful based on their slug.
 *
 * Route: /[locale]/locations/[slug]
 */
import type { Metadata } from "next";
import { draftMode } from "next/headers";

import { ContentSlugPage, buildContentPageMetadata } from "@/lib/contentful";
// Not re-exported from the barrel — it reads next/headers, which the barrel's
// client-reachable exports (ContentSlugPage → ComponentResolver) can't carry.
import { getTimelineFromRequest } from "@/lib/contentful/timeline";
import { reverseGeocode } from "@/lib/geocoding";
import type { TypeLocation, TypeSeo } from "@/types/contentful";

type ResolvedLocation = TypeLocation<undefined, string> & {
  fields: { seoMetadata?: TypeSeo<undefined, string> };
};

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const { isEnabled } = await draftMode();
  const timeline = await getTimelineFromRequest();
  return buildContentPageMetadata(
    "location",
    slug,
    locale,
    isEnabled,
    { titleField: "locationName" },
    timeline
  );
}

export default async function LocationRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale, slug } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();
  const timeline = await getTimelineFromRequest();

  // 3. Render the content, reverse-geocoding the location's coordinates for display
  return (
    <ContentSlugPage
      contentType="location"
      slug={slug}
      locale={locale}
      preview={isPreview}
      timeline={timeline}
      resolveExtraProps={async ({ data, locale }) => {
        const locationData = data as ResolvedLocation;
        const locationCoords = locationData.fields.address;
        const address = locationCoords
          ? await reverseGeocode(locationCoords.lat, locationCoords.lon)
          : null;

        return { address, locale };
      }}
    />
  );
}
