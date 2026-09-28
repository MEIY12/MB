import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeBlogPostSkeleton } from "./TypeBlogPost";
import type { TypeCallToActionSkeleton } from "./TypeCallToAction";
import type { TypeCaseStudySkeleton } from "./TypeCaseStudy";
import type { TypeContentHubSkeleton } from "./TypeContentHub";
import type { TypeEventSkeleton } from "./TypeEvent";
import type { TypeLinkSkeleton } from "./TypeLink";
import type { TypeLocationSkeleton } from "./TypeLocation";
import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypeNt_experienceSkeleton } from "./TypeNt_experience";
import type { TypeOrganizationSkeleton } from "./TypeOrganization";
import type { TypePersonSkeleton } from "./TypePerson";
import type { TypeQuoteSkeleton } from "./TypeQuote";
import type { TypeSupportArticleSkeleton } from "./TypeSupportArticle";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeCuratedCollectionFields {
  internalName: EntryFieldTypes.Symbol;
  heading?: EntryFieldTypes.Symbol;
  introduction?: EntryFieldTypes.RichText;
  viewMoreLink?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<TypeContentHubSkeleton | TypeLinkSkeleton | TypeUniquePageSkeleton>
  >;
  items: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      | TypeBlogPostSkeleton
      | TypeCallToActionSkeleton
      | TypeCaseStudySkeleton
      | TypeContentHubSkeleton
      | TypeEventSkeleton
      | TypeLocationSkeleton
      | TypeMediaWrapperSkeleton
      | TypeOrganizationSkeleton
      | TypePersonSkeleton
      | TypeQuoteSkeleton
      | TypeSupportArticleSkeleton
      | TypeUniquePageSkeleton
    >
  >;
  theme: EntryFieldTypes.Symbol<"Default" | "Emphasized" | "Subtle">;
  layout: EntryFieldTypes.Symbol<
    "Alternating Stack" | "Analogous" | "Carousel" | "Default" | "Stack"
  >;
  nt_experiences?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeNt_experienceSkeleton>>;
}

export type TypeCuratedCollectionSkeleton = EntrySkeletonType<
  TypeCuratedCollectionFields,
  "curatedCollection"
>;
export type TypeCuratedCollection<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeCuratedCollectionSkeleton, Modifiers, Locales>;
