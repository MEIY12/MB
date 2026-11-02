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
import type { TypeFaqItemSkeleton } from "./TypeFaqItem";
import type { TypeFlexFragmentSkeleton } from "./TypeFlexFragment";
import type { TypeLinkSkeleton } from "./TypeLink";
import type { TypeLocationSkeleton } from "./TypeLocation";
import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypeNt_experienceSkeleton } from "./TypeNt_experience";
import type { TypeOrganizationSkeleton } from "./TypeOrganization";
import type { TypePersonSkeleton } from "./TypePerson";
import type { TypeQuoteSkeleton } from "./TypeQuote";
import type { TypeSupportArticleSkeleton } from "./TypeSupportArticle";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeCollectionFields {
  internalName?: EntryFieldTypes.Symbol;
  heading?: EntryFieldTypes.Symbol;
  introduction?: EntryFieldTypes.RichText;
  viewMoreLink?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<TypeContentHubSkeleton | TypeLinkSkeleton | TypeUniquePageSkeleton>
  >;
  items?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      | TypeBlogPostSkeleton
      | TypeCallToActionSkeleton
      | TypeCaseStudySkeleton
      | TypeContentHubSkeleton
      | TypeEventSkeleton
      | TypeFaqItemSkeleton
      | TypeFlexFragmentSkeleton
      | TypeLocationSkeleton
      | TypeMediaWrapperSkeleton
      | TypeOrganizationSkeleton
      | TypePersonSkeleton
      | TypeQuoteSkeleton
      | TypeSupportArticleSkeleton
      | TypeUniquePageSkeleton
    >
  >;
  theme?: EntryFieldTypes.Symbol<"Default" | "Emphasized" | "Subtle">;
  layout?: EntryFieldTypes.Symbol<
    | "Accordion"
    | "Alternating Stack"
    | "Analogous"
    | "Carousel (Full)"
    | "Carousel (Multi)"
    | "Default"
    | "Grid"
    | "Stack"
    | "Tabs"
  >;
  nt_experiences?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeNt_experienceSkeleton>>;
}

export type TypeCollectionSkeleton = EntrySkeletonType<TypeCollectionFields, "collection">;
export type TypeCollection<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeCollectionSkeleton, Modifiers, Locales>;
