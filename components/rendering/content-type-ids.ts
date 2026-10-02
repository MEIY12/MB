/**
 * Canonical Contentful content type ids registered for rendering.
 * When adding a type: add its id here, add `configs/<name>.ts`, and register
 * that module in `configs/index.ts`.
 */
export const REGISTERED_CONTENT_TYPE_IDS = [
  "alert",
  "basicCollection",
  "blogPost",
  "callToAction",
  "caseStudy",
  "collection",
  "contentHub",
  "curatedCollection",
  "disclaimer",
  "dynamicCollection",
  "event",
  "factoid",
  "faqItem",
  "flexFragment",
  "location",
  "mediaWrapper",
  "organization",
  "person",
  "quote",
  "supportArticle",
  "uniquePage",
] as const;

export type ContentTypeId = (typeof REGISTERED_CONTENT_TYPE_IDS)[number];
