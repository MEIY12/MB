/**
 * Content-Type Render Configs Barrel
 *
 * Aggregates every per-type render config into a single ordered list for the registry.
 */
import alert from "./alert";
import basicCollection from "./basic-collection";
import blogPost from "./blog-post";
import callToAction from "./call-to-action";
import caseStudy from "./case-study";
import collection from "./collection";
import contentHub from "./content-hub";
import curatedCollection from "./curated-collection";
import disclaimer from "./disclaimer";
import dynamicCollection from "./dynamic-collection";
import event from "./event";
import factoid from "./factoid";
import faqItem from "./faq-item";
import flexFragment from "./flex-fragment";
import location from "./location";
import mediaWrapper from "./media-wrapper";
import organization from "./organization";
import person from "./person";
import quote from "./quote";
import supportArticle from "./support-article";
import uniquePage from "./unique-page";

/**
 * Ordered list of content-type render configs. Add a new default export from
 * `./your-type.ts` here when registering a Contentful type.
 */
export const contentTypeConfigs = [
  alert,
  basicCollection,
  blogPost,
  callToAction,
  caseStudy,
  collection,
  contentHub,
  curatedCollection,
  disclaimer,
  dynamicCollection,
  event,
  factoid,
  faqItem,
  flexFragment,
  location,
  mediaWrapper,
  organization,
  person,
  quote,
  supportArticle,
  uniquePage,
] as const;
