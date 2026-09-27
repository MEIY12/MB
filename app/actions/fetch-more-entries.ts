"use server";

/**
 * Fetch More Entries Server Action
 *
 * Server action for infinite-scroll / load-more pagination on ContentHub pages.
 * Wraps `getListingContent` with a `draftMode()` preview check.
 */
import { draftMode } from "next/headers";

import { type ContentfulEntry, getListingContent } from "@/lib/contentful";

export async function fetchMoreEntries({
  displayName,
  displayOrder,
  orderByField,
  locale,
  skip,
  limit,
}: {
  displayName: string | undefined;
  displayOrder: string | undefined;
  orderByField?: string;
  locale: string;
  skip: number;
  limit: number;
}): Promise<{ entries: ContentfulEntry[]; total: number }> {
  const { isEnabled: preview } = await draftMode();
  return getListingContent({
    dynamicContent: displayName ? [displayName] : [],
    displayOrder,
    orderByField,
    locale,
    preview,
    limit,
    skip,
  });
}
