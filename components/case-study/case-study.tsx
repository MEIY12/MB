/**
 * Case Study Component
 *
 * Renders a case study from Contentful with customer info, challenge, outcome, and story.
 * Used automatically by ComponentResolver for "caseStudy" content type.
 *
 * Page structure: hero → single-column body → related section (no sidebar TOC).
 */
import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import {
  type CollectionItem,
  ComponentResolver,
  LayoutResolver,
  type TypedEntry,
  type WithClassName,
} from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { CONTENT_TYPES, extractFirstAttributionName } from "@/lib/contentful";
import type { TypeCaseStudySkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type CaseStudyProps = WithClassName<TypedEntry<TypeCaseStudySkeleton>> & {
  /** Related content passed from page route (either from CMS or auto-fetched) */
  relatedContent?: TypedEntry<TypeCaseStudySkeleton>[];
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a Case Study Page with challenge, outcome, and story sections.
 *
 * Structure:
 * - Header (breadcrumb, title, customer supertitle, editorial thumbnail)
 * - Single-column `stack container`: challenge / outcome / metrics / quote / story
 * - Related case studies in `stack container`
 *
 * @example
 * ```tsx
 * <ComponentResolver data={caseStudyEntry} layoutType="page" extraProps={{ relatedContent }} />
 * ```
 */
export function CaseStudy(props: CaseStudyProps) {
  const { sys, fields, relatedContent, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const {
    title,
    editorialThumbnail,
    customer,
    challenge,
    outcome,
    metrics,
    customerQuote,
    editorializedStory,
  } = fields;
  const { getByKey } = useMicrocopy();

  const hasMetrics = metrics && metrics.length > 0;
  const hasQuote = customerQuote && customerQuote.length > 0;

  const caseStudyLabel = getByKey("caseStudy.breadcrumbLabel", CONTENT_TYPES.caseStudy.label);
  const customerName = extractFirstAttributionName(customer);

  return (
    <article className={className} data-component="case-study" data-variant="page">
      <header className="fullBleed bg-muted min-h-[150px] md:min-h-[250px]">
        <div className="relative container grid gap-8 py-12 md:grid-cols-2 md:py-24">
          <div className="flex flex-col justify-center">
            <Breadcrumb items={[{ label: caseStudyLabel, href: CONTENT_TYPES.caseStudy.prefix }]} />
            {customerName && <p className="text-muted-foreground mb-2 text-sm">{customerName}</p>}
            <h1
              className="mb-6 text-4xl leading-tight font-bold md:text-5xl"
              {...getProps("title")}
            >
              {title}
            </h1>
          </div>
        </div>
        {editorialThumbnail && (
          <div
            className="**:h-full md:absolute md:top-0 md:right-0 md:h-full md:w-1/2"
            {...getProps("editorialThumbnail")}
          >
            <ComponentResolver data={editorialThumbnail} extraProps={{ priority: true }} />
          </div>
        )}
      </header>
      <div className="stack container">
        {challenge && (
          <section>
            <h2 className="sectionHeading">{getByKey("caseStudy.challengeLabel", "Challenge")}</h2>
            <p className="text-muted-foreground whitespace-pre-wrap" {...getProps("challenge")}>
              {challenge}
            </p>
          </section>
        )}

        {outcome && (
          <section>
            <h2 className="sectionHeading">{getByKey("caseStudy.outcomeLabel", "Outcome")}</h2>
            <p className="text-muted-foreground whitespace-pre-wrap" {...getProps("outcome")}>
              {outcome}
            </p>
          </section>
        )}

        {hasMetrics && (
          <section>
            <h2 className="sectionHeading">{getByKey("caseStudy.metricsLabel", "Key Results")}</h2>
            <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
              {metrics.map((metric) => (
                <ComponentResolver key={metric.sys.id} data={metric} layoutType="generic" />
              ))}
            </div>
          </section>
        )}

        {hasQuote && (
          <section id="customer-quote">
            <h2 className="srOnly">{getByKey("caseStudy.quoteLabel", "Customer Quote")}</h2>
            {customerQuote.map((quote) => (
              <ComponentResolver key={quote.sys.id} data={quote} layoutType="editorial" />
            ))}
          </section>
        )}

        <ContentfulRichText
          document={editorializedStory}
          className="readingMeasure"
          {...getProps("editorializedStory")}
        />
      </div>

      {relatedContent && relatedContent.length > 0 && (
        <div className="stack container">
          <hr className="border-border border-t" />
          <section>
            <h2 className="sectionHeading">{getByKey("caseStudy.relatedLabel", "Related")}</h2>
            <LayoutResolver
              layout="Default"
              items={relatedContent as CollectionItem[]}
              itemLayoutType="generic"
            />
          </section>
        </div>
      )}
    </article>
  );
}
