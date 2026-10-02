import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeAlertSkeleton } from "./TypeAlert";
import type { TypeBasicCollectionSkeleton } from "./TypeBasicCollection";
import type { TypeBlogPostSkeleton } from "./TypeBlogPost";
import type { TypeCallToActionSkeleton } from "./TypeCallToAction";
import type { TypeCaseStudySkeleton } from "./TypeCaseStudy";
import type { TypeCollectionSkeleton } from "./TypeCollection";
import type { TypeContentHubSkeleton } from "./TypeContentHub";
import type { TypeCuratedCollectionSkeleton } from "./TypeCuratedCollection";
import type { TypeDynamicCollectionSkeleton } from "./TypeDynamicCollection";
import type { TypeEventSkeleton } from "./TypeEvent";
import type { TypeFlexFragmentSkeleton } from "./TypeFlexFragment";
import type { TypeLocationSkeleton } from "./TypeLocation";
import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypeQuoteSkeleton } from "./TypeQuote";
import type { TypeSeoSkeleton } from "./TypeSeo";
import type { TypeSupportArticleSkeleton } from "./TypeSupportArticle";

export interface TypeUniquePageFields {
  internalName: EntryFieldTypes.Symbol;
  parent?: EntryFieldTypes.EntryLink<TypeContentHubSkeleton | TypeUniquePageSkeleton>;
  title: EntryFieldTypes.Symbol;
  slug: EntryFieldTypes.Symbol;
  teaser?: EntryFieldTypes.Text;
  editorialThumbnail: EntryFieldTypes.EntryLink<TypeMediaWrapperSkeleton>;
  hero?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      | TypeBlogPostSkeleton
      | TypeCallToActionSkeleton
      | TypeCaseStudySkeleton
      | TypeContentHubSkeleton
      | TypeEventSkeleton
      | TypeLocationSkeleton
      | TypeUniquePageSkeleton
    >
  >;
  content: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      | TypeAlertSkeleton
      | TypeBasicCollectionSkeleton
      | TypeBlogPostSkeleton
      | TypeCallToActionSkeleton
      | TypeCaseStudySkeleton
      | TypeCollectionSkeleton
      | TypeCuratedCollectionSkeleton
      | TypeDynamicCollectionSkeleton
      | TypeEventSkeleton
      | TypeFlexFragmentSkeleton
      | TypeQuoteSkeleton
      | TypeSupportArticleSkeleton
    >
  >;
  seoMetadata?: EntryFieldTypes.EntryLink<TypeSeoSkeleton>;
}

export type TypeUniquePageSkeleton = EntrySkeletonType<TypeUniquePageFields, "uniquePage">;
export type TypeUniquePage<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeUniquePageSkeleton, Modifiers, Locales>;
