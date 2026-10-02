/**
 * Content Hub Component
 *
 * Renders a contentHub entry with server-fetched listing content, optional
 * filters, and load more.
 */

"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { fetchMoreEntries } from "@/app/actions/fetch-more-entries";
import { useMicrocopy } from "@/components/global-settings";
import { useDraftMode, usePreviewProps } from "@/components/preview";
import {
  type CollectionItem,
  ComponentResolver,
  type ContentfulEntry,
  LayoutResolver,
  type TypedEntry,
  type WithClassName,
} from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import {
  CONTENT_TYPE_ORDER_FIELDS,
  DEFAULT_LOCALE,
  ITEMS_PER_PAGE,
  cleanEncodedText,
  getDisplayNameForContentType,
  toContentTypeId,
} from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeContentHubSkeleton } from "@/types/contentful";

import { ContentHubFilters } from "./content-hub-filters";

// =============================================================================
// Types
// =============================================================================

type ContentHubProps = WithClassName<TypedEntry<TypeContentHubSkeleton>> & {
  dynamicContentEntries?: ContentfulEntry[];
  /** Total number of entries available for load more */
  total?: number;
  contentTypeIds?: string[];
  activeFilter?: string;
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a contentHub entry: hero, optional filters, paginated listing, and Load More.
 */
export function ContentHub({
  sys,
  fields,
  dynamicContentEntries = [],
  total: initialTotal = 0,
  contentTypeIds = [],
  activeFilter,
  className,
}: ContentHubProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { internalName, hero, title, editorialThumbnail, content, displayOrder } = fields;
  const hasHero = hero && hero.length > 0;
  const { getByKey } = useMicrocopy();
  const isDraftMode = useDraftMode();
  const params = useParams();
  const locale = (params?.locale as string) ?? DEFAULT_LOCALE;

  const [entries, setEntries] = useState<ContentfulEntry[]>(dynamicContentEntries);
  const [total, setTotal] = useState(initialTotal);
  const [isPending, startTransition] = useTransition();
  const [refreshNeeded, setRefreshNeeded] = useState(false);
  const prevFieldsRef = useRef({ content, displayOrder });

  useEffect(() => {
    if (!isDraftMode) return;

    const fieldsChanged =
      prevFieldsRef.current.content !== content ||
      prevFieldsRef.current.displayOrder !== displayOrder;

    if (fieldsChanged && prevFieldsRef.current.content !== undefined) {
      setRefreshNeeded(true);
    }

    prevFieldsRef.current = { content, displayOrder };
  }, [content, displayOrder, isDraftMode]);

  const contentTypeId = toContentTypeId(content);
  const displayName = contentTypeId ? getDisplayNameForContentType(contentTypeId) : undefined;
  const orderByField = contentTypeId ? CONTENT_TYPE_ORDER_FIELDS[contentTypeId] : undefined;
  const cleanedDisplayOrder = cleanEncodedText(displayOrder);

  const hasMore = entries.length < total;
  const showFilters = contentTypeIds.length > 1;

  function loadMore() {
    startTransition(async () => {
      const result = await fetchMoreEntries({
        displayName,
        displayOrder: cleanedDisplayOrder,
        orderByField,
        locale,
        skip: entries.length,
        limit: ITEMS_PER_PAGE,
      });
      setEntries((prev) => [...prev, ...result.entries]);
      setTotal(result.total);
    });
  }

  return (
    <article className={className} data-component="content-hub" data-variant="page">
      {refreshNeeded && (
        <div
          role="alert"
          className="relative left-1/2 mb-4 w-screen -translate-x-1/2 border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950"
        >
          <div className="container flex items-start gap-3">
            <PhosphorIcon
              name="WarningOctagon"
              className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400"
            />
            <div>
              <p className="mb-0 leading-tight font-medium">Hub settings changed</p>
              <p className="text-sm leading-relaxed">Refresh the page to see updates.</p>
            </div>
          </div>
        </div>
      )}
      {internalName && <h1 className="srOnly">{internalName}</h1>}

      {hasHero ? (
        <div className="fullBleed">
          {hero.length === 1 ? (
            <ComponentResolver data={hero[0]} layoutType="hero" />
          ) : (
            <LayoutResolver layout="Carousel" items={hero as CollectionItem[]} />
          )}
        </div>
      ) : (
        <div
          className="fullBleed bg-muted flex flex-col items-center justify-center gap-4 px-8 py-16"
          data-component="content-hub"
          data-variant="page-hero"
        >
          {editorialThumbnail && (
            <div
              className="relative aspect-video w-full max-w-2xl overflow-hidden rounded-lg **:absolute **:inset-0 **:h-full"
              {...getProps("editorialThumbnail")}
            >
              <ComponentResolver data={editorialThumbnail} extraProps={{ priority: true }} />
            </div>
          )}
          <h1 className="text-center text-4xl font-bold" {...getProps("title")}>
            {title}
          </h1>
        </div>
      )}

      <section className={cn("container", "mt-8")}>
        {showFilters && (
          <ContentHubFilters contentTypeIds={contentTypeIds} activeFilter={activeFilter} />
        )}

        {entries.length > 0 ? (
          <LayoutResolver layout="Default" items={entries as CollectionItem[]} />
        ) : (
          <p className="text-muted-foreground text-center">
            {activeFilter
              ? getByKey("contentHub.noFilteredContent", "No content matches this filter.")
              : getByKey("contentHub.noContent", "No content found.")}
          </p>
        )}

        {hasMore && (
          <div className="mt-8 flex justify-center">
            <Button variant="secondary" onClick={loadMore} disabled={isPending}>
              {isPending
                ? getByKey("collection.loading", "Loading…")
                : getByKey("collection.loadMore", "Load More")}
            </Button>
          </div>
        )}
      </section>
    </article>
  );
}
