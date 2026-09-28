/**
 * Component Preview Route
 *
 * Renders any Contentful entry by ID with a layout selector.
 * Draft-only — returns 404 when draft mode is off.
 *
 * Route: /[locale]/component/[id]
 */
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";

import { Disclaimers, DisclaimersProvider } from "@/components/disclaimers";
import { getAvailableLayouts } from "@/components/rendering/component-registry";
import type { TypedEntry } from "@/components/rendering/types";
import {
  CONTENT_TYPE_ORDER_FIELDS,
  DYNAMIC_COLLECTION_PAGE_SIZE,
  cleanEncodedText,
  findEntriesByContentType,
  getContentById,
  getDisplayNameForContentType,
  getListingContent,
  toContentTypeId,
} from "@/lib/contentful";
// Not re-exported from the barrel — it reads next/headers, which the barrel's
// client-reachable exports (ComponentResolver) can't carry.
import { getTimelineFromRequest } from "@/lib/contentful/timeline";
import type { TypeDisclaimerSkeleton } from "@/types/contentful/TypeDisclaimer";
import type { TypeDynamicCollectionSkeleton } from "@/types/contentful/TypeDynamicCollection";

import styles from "./component-preview.module.css";
import { LayoutSelector } from "./layout-selector";

// =============================================================================
// Types
// =============================================================================

type PageProps = {
  params: Promise<{ locale: string; id: string }>;
};

// =============================================================================
// Page Component
// =============================================================================

export default async function ComponentPreviewRoute({ params }: PageProps) {
  // 1. Extract route params
  const { locale, id } = await params;

  // 2. Check if we're in preview mode, component can only be previewed in draft mode
  const { isEnabled: isPreview } = await draftMode();
  if (!isPreview) {
    return notFound();
  }

  // 3. Fetch the content
  const timeline = await getTimelineFromRequest();
  const data = await getContentById(id, locale, isPreview, timeline);

  if (!data) {
    return notFound();
  }

  // 4. Find disclaimer entries in nested data (includes the root when it is a disclaimer)
  const disclaimers = findEntriesByContentType(
    data,
    "disclaimer"
  ) as TypedEntry<TypeDisclaimerSkeleton>[];

  // 5. Resolve available layouts for the content type
  const contentType = data.sys.contentType.sys.id;
  const availableLayouts = getAvailableLayouts(contentType);

  // 6. For dynamicCollection entries, fetch listing content (same as [[...slug]] uniquePage path)
  let extraProps: Record<string, unknown> = {};
  if (contentType === "dynamicCollection") {
    const { collectionType, displayOrder } = (data as TypedEntry<TypeDynamicCollectionSkeleton>)
      .fields;
    const contentTypeId = toContentTypeId(collectionType);

    if (contentTypeId) {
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
      extraProps = {
        dynamicContentEntries: entries,
      };
    }
  }

  return (
    <DisclaimersProvider disclaimers={disclaimers}>
      <header className={`container ${styles.header}`}>
        <h1 className={styles.heading}>Display Preview</h1>
        <p className={styles.description}>
          This is a preview of the component. The goal is to help you understand how the content
          will look and behave outside the context of a page.
        </p>
      </header>
      <LayoutSelector
        data={data}
        availableLayouts={availableLayouts}
        extraProps={extraProps}
        key={data.sys.id + "layout-selector"}
      />
      <Disclaimers />
    </DisclaimersProvider>
  );
}
