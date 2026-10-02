/**
 * Blog Post Component
 *
 * Renders a blog post from Contentful with title, teaser, body, and related posts.
 * Used automatically by ComponentResolver for "blogPost" content type.
 */
import { useMicrocopy } from "@/components/global-settings";
import { usePreviewProps } from "@/components/preview";
import {
  CollectionItem,
  ComponentResolver,
  LayoutResolver,
  type TypedEntry,
  type WithClassName,
} from "@/components/rendering";
import { ContentfulRichText, SectionNav, extractHeadings } from "@/components/rich-text";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { CONTENT_TYPES, extractPersonDisplayData, isContentfulEntry } from "@/lib/contentful";
import { formatPublishDate } from "@/lib/utils";
import type { TypeBlogPostSkeleton, TypePersonSkeleton } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

type BlogPostProps = WithClassName<TypedEntry<TypeBlogPostSkeleton>> & {
  relatedContent?: TypedEntry<TypeBlogPostSkeleton>[];
};

// =============================================================================
// Component
// =============================================================================

/**
 * Renders a full blog post page: hero, sidebar attribution, body richtext, and related posts.
 */
export function BlogPost(props: BlogPostProps) {
  const { sys, fields, relatedContent, className } = props;
  // REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
  const { getProps } = usePreviewProps({ sys });
  const { title, editorialThumbnail, publishDate, author, body } = fields;
  const { getByKey } = useMicrocopy();

  const headings = body ? extractHeadings(body) : [];
  const blogLabel = getByKey("blog.breadcrumbLabel", CONTENT_TYPES.blogPost.label);
  const authors = (author ?? []).filter(isContentfulEntry) as TypedEntry<TypePersonSkeleton>[];
  const hasAuthors = authors.length > 0;

  return (
    <article className={className} data-component="blog-post" data-variant="page">
      <header className="fullBleed bg-muted min-h-[150px] md:min-h-[250px]">
        <div className="relative container grid gap-8 py-12 md:grid-cols-2 md:py-24">
          <div className="flex flex-col justify-center">
            <Breadcrumb items={[{ label: blogLabel, href: CONTENT_TYPES.blogPost.prefix }]} />
            <h1
              className="mb-6 text-4xl leading-tight font-bold md:text-5xl"
              {...getProps("title")}
            >
              {title}
            </h1>
            {publishDate && (
              <p className="text-muted-foreground text-sm">
                {getByKey("blog.publishedLabel", "Published on")} {formatPublishDate(publishDate)}
              </p>
            )}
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
      <section className="pageBody container">
        <aside className="sidebarColumn stack">
          {hasAuthors && (
            <div>
              <p className="mb-3 font-bold">{getByKey("blog.authorsLabel", "Written by")}</p>
              <div className="mb-4 flex -space-x-2">
                {authors.map((person) => (
                  <ComponentResolver
                    key={person.sys.id}
                    data={person}
                    layoutType="avatar"
                    extraProps={{ variant: "circle" }}
                  />
                ))}
              </div>
              <div className="space-y-3">
                {authors.map((person) => {
                  const { fullName, role } = extractPersonDisplayData(person.fields);
                  return (
                    <div key={person.sys.id}>
                      <p className="font-medium">{fullName}</p>
                      {role && <p className="text-muted-foreground text-sm">{role}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {hasAuthors && headings.length > 0 && (
            <hr className="border-border desktopOnly border-t" />
          )}
          <SectionNav headings={headings} />
        </aside>
        <ContentfulRichText document={body} className="readingMeasure" {...getProps("body")} />
      </section>
      <div className="stack container">
        {hasAuthors && (
          <>
            <hr className="border-border border-t" />
            <section>
              <h2 className="sectionHeading">
                {getByKey("blog.meetAuthorsLabel", "Meet the Authors")}
              </h2>
              <div className="grid gap-6 md:grid-cols-3">
                {authors.map((item) => (
                  <ComponentResolver key={item.sys.id} data={item} layoutType="editorial" />
                ))}
              </div>
            </section>
          </>
        )}
        {relatedContent && relatedContent.length > 0 && (
          <>
            <hr className="border-border border-t" />
            <section>
              <h2 className="sectionHeading">
                {getByKey("blog.relatedLabel", "Related articles")}
              </h2>
              <LayoutResolver
                layout="Default"
                items={relatedContent as CollectionItem[]}
                itemLayoutType="card"
              />
            </section>
          </>
        )}
      </div>
    </article>
  );
}
