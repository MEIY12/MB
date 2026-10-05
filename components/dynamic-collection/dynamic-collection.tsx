/**
 * Dynamic Collection Component
 *
 * Renders a dynamicCollection entry with a fixed first page of listing content
 * (3 items). Full listings are reached via viewMoreLink — there is no Load More.
 */

"use client";

import { useEffect, useRef, useState } from "react";

import { useMicrocopy } from "@/components/global-settings";
import { useDraftMode, usePreviewProps } from "@/components/preview";
import {
  type CollectionItem,
  type ContentfulEntry,
  LayoutResolver,
  type TypedEntry,
  type WithClassName,
} from "@/components/rendering";
import { CollectionHeader } from "@/components/ui/collection-header";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { sectionVariants } from "@/components/ui/section-theme";
import { extractClickThroughButtons } from "@/lib/contentful";
import { cn } from "@/lib/utils";
import type { TypeDynamicCollectionSkeleton } from "@/types/contentful";

type DynamicCollectionProps = WithClassName<TypedEntry<TypeDynamicCollectionSkeleton>> & {
  dynamicContentEntries?: ContentfulEntry[];
};

/**
 * Renders a dynamicCollection entry: fixed first-page listing + optional "view more" link.
 */
export function DynamicCollection({
  sys,
  fields,
  dynamicContentEntries = [],
  className,
}: DynamicCollectionProps) {
  const { heading, introduction, viewMoreLink, theme, collectionType, displayOrder } = fields;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { getByKey } = useMicrocopy();
  const isDraftMode = useDraftMode();

  const [refreshNeeded, setRefreshNeeded] = useState(false);
  const prevFieldsRef = useRef({ collectionType, displayOrder });

  useEffect(() => {
    if (!isDraftMode) return;

    const fieldsChanged =
      prevFieldsRef.current.collectionType !== collectionType ||
      prevFieldsRef.current.displayOrder !== displayOrder;

    if (fieldsChanged && prevFieldsRef.current.collectionType !== undefined) {
      setRefreshNeeded(true);
    }

    prevFieldsRef.current = { collectionType, displayOrder };
  }, [collectionType, displayOrder, isDraftMode]);

  const entries = dynamicContentEntries;

  const viewMoreButtons = extractClickThroughButtons(
    viewMoreLink,
    getByKey("curatedCollection.viewAllLabel", "View All")
  );

  return (
    <>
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
              <p className="mb-0 leading-tight font-medium">Collection settings changed</p>
              <p className="text-sm leading-relaxed">Refresh the page to see updates.</p>
            </div>
          </div>
        </div>
      )}
      <div
        className={cn("group/dynamic", sectionVariants({ theme }), className)}
        data-theme={theme}
        data-component="dynamic-collection"
        data-variant="generic"
      >
        <CollectionHeader
          heading={heading}
          headingProps={getProps("heading")}
          introductionProps={getProps("introduction")}
          introduction={introduction}
          viewMoreLink={viewMoreLink}
          theme={theme === "Emphasized" ? "Bold" : "Default"}
        />
        <LayoutResolver layout="Default" items={entries as CollectionItem[]} />
        {viewMoreButtons.length > 0 && (
          <div className="mt-6 flex justify-center gap-2">
            {viewMoreButtons.map((btn) => (
              <a key={btn.id} href={btn.href} className="text-primary underline">
                {btn.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
