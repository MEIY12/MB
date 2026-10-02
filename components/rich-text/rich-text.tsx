/**
 * Contentful Rich Text Component
 *
 * Renders a Contentful Rich Text `Document` as React nodes with heading IDs and
 * embedded-entry routing through `ComponentResolver`.
 */
"use client";
import { isMergeTagEntry } from "@contentful/optimization-react-web/api-schemas";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import {
  BLOCKS,
  type Block,
  type Document,
  INLINES,
  type Inline,
} from "@contentful/rich-text-types";
import type { ReactNode } from "react";

import { MergeTag, useIsP13nEnabled } from "@/components/optimization";
import { ComponentResolver } from "@/components/rendering";
import { type Slugger, cn, createSlugger } from "@/lib/utils";

// =============================================================================
// Helpers
// =============================================================================

/**
 * Extracts text content from a rich text node for generating heading IDs.
 */
function getTextFromNode(node: Block | Inline): string {
  return node.content
    .filter((child) => child.nodeType === "text")
    .map((child) => (child as { value: string }).value)
    .join("");
}

/**
 * Creates a heading renderer that adds an ID for anchor linking.
 */
function createHeadingRenderer(Tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6", slugger: Slugger) {
  const HeadingComponent = (node: Block | Inline, children: ReactNode) => {
    const text = getTextFromNode(node);
    const slug = slugger.getUniqueSlug(text);

    return <Tag id={slug}>{children}</Tag>;
  };
  HeadingComponent.displayName = `Heading${Tag.toUpperCase()}`;
  return HeadingComponent;
}

// =============================================================================
// Types
// =============================================================================

interface ContentfulRichTextProps extends React.HTMLAttributes<HTMLDivElement> {
  document: Document | undefined;
  className?: string;
}

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Contentful Rich Text document.
 *
 * Converts a `Document` to React nodes via `documentToReactComponents`,
 * adding slug IDs to headings for TOC anchor links, and routing embedded
 * entries through `ComponentResolver`. Wrapped in `prose` (Tailwind
 * typography plugin) for default typographic styling.
 *
 * @example
 * ```tsx
 * <ContentfulRichText document={blogPost.fields.body} />
 * ```
 */
export function ContentfulRichText({ document, className, ...props }: ContentfulRichTextProps) {
  const isP13nEnabled = useIsP13nEnabled();

  if (!document) {
    return null;
  }

  // Create a slugger for unique heading IDs when duplicate headings exist
  const slugger = createSlugger();

  const options = {
    renderNode: {
      // Headings with IDs for table of contents anchor linking
      [BLOCKS.HEADING_1]: createHeadingRenderer("h1", slugger),
      [BLOCKS.HEADING_2]: createHeadingRenderer("h2", slugger),
      [BLOCKS.HEADING_3]: createHeadingRenderer("h3", slugger),
      [BLOCKS.HEADING_4]: createHeadingRenderer("h4", slugger),
      [BLOCKS.HEADING_5]: createHeadingRenderer("h5", slugger),
      [BLOCKS.HEADING_6]: createHeadingRenderer("h6", slugger),
      // Addresses embedded entries and use ComponentResolver to render the content
      [BLOCKS.EMBEDDED_ENTRY]: (node: Block | Inline) => {
        return <ComponentResolver data={node.data.target} layoutType="embedded-block" />;
      },
      // Inline entries: `nt_mergetag` entries render visitor-specific text via the
      // Optimization SDK (falling back to `nt_fallback` when disabled/unresolved);
      // everything else routes through ComponentResolver as usual.
      [INLINES.EMBEDDED_ENTRY]: (node: Block | Inline) => {
        const entry = node.data.target;

        if (isMergeTagEntry(entry)) {
          if (!isP13nEnabled) {
            return <>{entry.fields.nt_fallback}</>;
          }
          return <MergeTag entry={entry} />;
        }

        return <ComponentResolver data={entry} layoutType="inline-block" />;
      },
    },
  };
  return (
    // `...props` lets callers spread inspector-mode tags (`usePreviewProps`) onto the root.
    <div className={cn("prose max-w-none", className)} {...props}>
      {documentToReactComponents(document, options)}
    </div>
  );
}
