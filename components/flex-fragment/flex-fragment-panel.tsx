/**
 * Flex Fragment Panel Component
 *
 * Tab-panel body for the flexFragment content type — renders the body as rich text.
 */
"use client";

import type { TypedEntry, WithClassName } from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import type { TypeFlexFragmentSkeleton } from "@/types/contentful";

type FlexFragmentPanelProps = WithClassName<TypedEntry<TypeFlexFragmentSkeleton>>;

export function FlexFragmentPanel(props: FlexFragmentPanelProps) {
  const { fields, className } = props;
  return (
    <article className={className} data-component="flex-fragment" data-variant="panel">
      <ContentfulRichText document={fields.body} />
    </article>
  );
}
