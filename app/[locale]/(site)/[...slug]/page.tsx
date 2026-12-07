/**
 * Page Route
 *
 * Renders pages from Contentful based on their slug.
 * Supports both uniquePage and contentHub content types, with uniquePage taking priority.
 * Supports nested slugs like "products/featured" via parent chain traversal.
 *
 * Route: /[locale]/[...slug]
 */
import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";

import { Disclaimers, DisclaimersProvider } from "@/components/disclaimers";
import { ComponentResolver, type TypedEntry } from "@/components/rendering";
import {
  CONTENT_TYPE_ORDER_FIELDS,
  DYNAMIC_COLLECTION_PAGE_SIZE,
  ITEMS_PER_PAGE,
  buildPageByPathMetadata,
  cleanEncodedText,
  findEntriesByContentType,
  getDisplayNameForContentType,
  getListingContent,
  getPageByPath,
  toContentTypeId,
} from "@/lib/contentful";
// Not re-exported from the barrel — it reads next/headers, which the barrel's
// client-reachable exports (ComponentResolver) can't carry.
import { getTimelineFromRequest } from "@/lib/contentful/timeline";
import { MACRO_HOME_SLUG } from "@/lib/macro-home/content";
import type { TypeContentHub } from "@/types/contentful";
import type { TypeDisclaimerSkeleton } from "@/types/contentful/TypeDisclaimer";
import type { TypeDynamicCollectionSkeleton } from "@/types/contentful/TypeDynamicCollection";

type PageProps = {
  params: Promise<{ locale: string; slug: string[] }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const pathSegments = slug;
  if (pathSegments.join("/") === MACRO_HOME_SLUG) {
    return { title: "Banco Macro", description: "Banco Macro — Inicio" };
  }
  const { isEnabled } = await draftMode();
  const timeline = await getTimelineFromRequest();
  return buildPageByPathMetadata(pathSegments, locale, isEnabled, {}, timeline);
}

// =============================================================================
// Page Component
// =============================================================================

export default async function PageRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale, slug } = await params;
  const pathSegments = slug;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();
  const timeline = await getTimelineFromRequest();

  // 3. Fetch the content (uniquePage or contentHub) using parent chain verification
  const result = await getPageByPath(pathSegments, locale, isPreview, timeline);

  if (!result) {
    return notFound();
  }

  const { entry, contentType } = result;

  if (contentType === "uniquePage" && pathSegments.join("/") === MACRO_HOME_SLUG) {
    const { redirect } = await import("next/navigation");
    redirect(`/${locale}/home-page`);
  }

  // 4. For contentHub entries, fetch the first page of content
  let extraProps: Record<string, unknown> = {};
  if (contentType === "contentHub") {
    const contentHubFields = (entry as TypeContentHub<undefined, string>).fields;
    const contentTypeId = toContentTypeId(contentHubFields.content);
    const displayName = contentTypeId ? getDisplayNameForContentType(contentTypeId) : undefined;
    // Use content-type-specific date field for sorting (see CONTENT_TYPE_ORDER_FIELDS in config.ts)
    const orderByField = contentTypeId ? CONTENT_TYPE_ORDER_FIELDS[contentTypeId] : undefined;

    const { entries: dynamicContentEntries, total } = await getListingContent({
      dynamicContent: displayName ? [displayName] : [],
      displayOrder: cleanEncodedText(contentHubFields.displayOrder),
      orderByField,
      locale,
      preview: isPreview,
      limit: ITEMS_PER_PAGE,
      skip: 0,
    });

    extraProps = {
      dynamicContentEntries,
      displayName,
      total,
    };
  }

  // 5. For uniquePage entries, detect and fetch data for Dynamic Collection components
  if (contentType === "uniquePage") {
    // Find all dynamicCollection entries in the page (Contentful content type ID)
    const dynamicCollections = findEntriesByContentType(
      entry,
      "dynamicCollection"
    ) as TypedEntry<TypeDynamicCollectionSkeleton>[];

    if (dynamicCollections.length > 0) {
      const collectionResults = await Promise.all(
        dynamicCollections.map(async (collection) => {
          const { collectionType, displayOrder } = collection.fields;
          const contentTypeId = toContentTypeId(collectionType);

          if (!contentTypeId) return { id: collection.sys.id, entries: [] };

          const displayName = getDisplayNameForContentType(contentTypeId);
          const orderByField = CONTENT_TYPE_ORDER_FIELDS[contentTypeId];

          const { entries } = await getListingContent({
            dynamicContent: displayName ? [displayName] : [],
            displayOrder: cleanEncodedText(displayOrder),
            orderByField,
            locale,
            preview: isPreview,
            limit: DYNAMIC_COLLECTION_PAGE_SIZE,
          });

          return {
            id: collection.sys.id,
            entries,
          };
        })
      );

      // Build map keyed by entry ID
      const dynamicCollectionData = Object.fromEntries(
        collectionResults.map(({ id, entries }) => [id, { entries }])
      );

      extraProps.dynamicCollectionData = dynamicCollectionData;
    }
  }

  // 6. Find all disclaimer entries in the nested data structure, in document order
  const disclaimers = findEntriesByContentType(
    entry,
    "disclaimer"
  ) as TypedEntry<TypeDisclaimerSkeleton>[];

  return (
    <DisclaimersProvider disclaimers={disclaimers}>
      <ComponentResolver data={entry} layoutType="page" extraProps={extraProps} />
      <Disclaimers />
    </DisclaimersProvider>
  );
}
