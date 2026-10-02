/**
 * Support Article Component
 *
 * Renders a support article from Contentful with title, body, TOC, and FAQ.
 * Used automatically by ComponentResolver for "supportArticle" content type.
 *
 * Page structure mirrors blog-post: header band → sidebar + body → below sections.
 */
import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import {
  type CollectionItem,
  LayoutResolver,
  type TypedEntry,
  type WithClassName,
} from "@/components/rendering";
import { ContentfulRichText, SectionNav, extractHeadings } from "@/components/rich-text";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { CONTENT_TYPES } from "@/lib/contentful";
import type { TypeSupportArticleSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type SupportArticleProps = WithClassName<TypedEntry<TypeSupportArticleSkeleton>>;

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Support Article Page with optional FAQ section.
 *
 * Structure (same ladder as blog-post):
 * - Header band with breadcrumbs + title
 * - `pageBody`: sidebar TOC + rich text body
 * - Below: FAQ accordion in `stack container`
 *
 * @example
 * ```tsx
 * <ComponentResolver data={supportArticleEntry} layoutType="page" />
 * ```
 */
export function SupportArticle({ sys, fields, className }: SupportArticleProps) {
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, body, frequentlyAskedQuestions } = fields;
  const { getByKey } = useMicrocopy();

  const headings = body ? extractHeadings(body) : [];
  const hasFaq = frequentlyAskedQuestions && frequentlyAskedQuestions.length > 0;
  const supportLabel = getByKey("support.breadcrumbLabel", CONTENT_TYPES.supportArticle.label);

  return (
    <article className={className} data-component="support-article" data-variant="page">
      <header className="fullBleed bg-muted min-h-[150px] md:min-h-[200px]">
        <div className="container py-12 md:py-16">
          <Breadcrumb
            items={[{ label: supportLabel, href: CONTENT_TYPES.supportArticle.prefix }]}
          />
          <h1 className="mb-4 text-4xl leading-tight font-bold md:text-5xl" {...getProps("title")}>
            {title}
          </h1>
        </div>
      </header>

      <section className="pageBody container">
        <aside className="sidebarColumn stack">
          <SectionNav headings={headings} />
        </aside>
        <ContentfulRichText document={body} className="readingMeasure" {...getProps("body")} />
      </section>

      {hasFaq && (
        <div className="stack container">
          <hr className="border-border border-t" />
          <section>
            <h2 className="sectionHeading">
              {getByKey("support.faqLabel", "Frequently Asked Questions")}
            </h2>
            <LayoutResolver
              layout="Accordion"
              items={frequentlyAskedQuestions as CollectionItem[]}
            />
          </section>
        </div>
      )}
    </article>
  );
}
