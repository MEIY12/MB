import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeBlogPostSkeleton } from "./TypeBlogPost";
import type { TypeCaseStudySkeleton } from "./TypeCaseStudy";
import type { TypeContentHubSkeleton } from "./TypeContentHub";
import type { TypeLocationSkeleton } from "./TypeLocation";
import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypePersonSkeleton } from "./TypePerson";
import type { TypeSupportArticleSkeleton } from "./TypeSupportArticle";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeLinkFields {
  internalName?: EntryFieldTypes.Symbol;
  label?: EntryFieldTypes.Symbol;
  icon?: EntryFieldTypes.Object;
  internalTarget?: EntryFieldTypes.EntryLink<
    | TypeBlogPostSkeleton
    | TypeCaseStudySkeleton
    | TypeContentHubSkeleton
    | TypeLocationSkeleton
    | TypeMediaWrapperSkeleton
    | TypePersonSkeleton
    | TypeSupportArticleSkeleton
    | TypeUniquePageSkeleton
  >;
  urlTarget?: EntryFieldTypes.Symbol;
}

export type TypeLinkSkeleton = EntrySkeletonType<TypeLinkFields, "link">;
export type TypeLink<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeLinkSkeleton, Modifiers, Locales>;
