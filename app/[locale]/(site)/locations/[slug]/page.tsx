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
  return buildContentPageMetadata("location", slug, locale, isEnabled, {
    titleField: "locationName",
  });
}

export default async function LocationRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale, slug } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();

  // 3. Render the content, reverse-geocoding the location's coordinates for display
  return (
    <ContentSlugPage
      contentType="location"
      slug={slug}
      locale={locale}
      preview={isPreview}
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
