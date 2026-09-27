/**
 * Contentful Plain Text — Rich text as a string
 *
 * Sibling of `ContentfulRichText` for contexts that need unformatted text
 * (card previews, aria labels, truncated summaries) instead of React nodes.
 */
import { documentToPlainTextString } from "@contentful/rich-text-plain-text-renderer";
import type { Document } from "@contentful/rich-text-types";

// =============================================================================
// Types
// =============================================================================

interface ContentfulPlainTextProps {
  document: Document | undefined;
  /**
   * Separator inserted between block-level nodes.
   * Defaults to `\n\n` (package default).
   */
  blockSeparator?: string;
}

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Contentful Rich Text document as plain text via
 * [`documentToPlainTextString`](https://github.com/contentful/rich-text/tree/master/packages/rich-text-plain-text-renderer).
 * Marks, embeds, and structure are stripped; only text content remains.
 *
 * @example
 * ```tsx
 * <ContentfulPlainText document={cta.fields.body} />
 * ```
 */
export function ContentfulPlainText({ document, blockSeparator }: ContentfulPlainTextProps) {
  if (!document) {
    return null;
  }

  return <>{documentToPlainTextString(document, blockSeparator)}</>;
}
