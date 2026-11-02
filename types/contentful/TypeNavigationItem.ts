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
import type { TypeFlexFragmentSkeleton } from "./TypeFlexFragment";
import type { TypeLinkSkeleton } from "./TypeLink";
import type { TypeLocationSkeleton } from "./TypeLocation";
import type { TypeMicrocopySkeleton } from "./TypeMicrocopy";
import type { TypePersonSkeleton } from "./TypePerson";
import type { TypeSupportArticleSkeleton } from "./TypeSupportArticle";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeNavigationItemFields {
  internalName?: EntryFieldTypes.Symbol;
  target?: EntryFieldTypes.EntryLink<
    | TypeBlogPostSkeleton
    | TypeCaseStudySkeleton
    | TypeContentHubSkeleton
    | TypeEventSkeleton
    | TypeLinkSkeleton
    | TypeLocationSkeleton
    | TypePersonSkeleton
    | TypeSupportArticleSkeleton
    | TypeUniquePageSkeleton
  >;
  icon?: EntryFieldTypes.Object;
  label?: EntryFieldTypes.Symbol;
  tag?: EntryFieldTypes.Symbol<"Featured" | "New">;
  description?: EntryFieldTypes.Text;
  children?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      | TypeBlogPostSkeleton
      | TypeCaseStudySkeleton
      | TypeContentHubSkeleton
      | TypeEventSkeleton
      | TypeLinkSkeleton
      | TypeLocationSkeleton
      | TypeMicrocopySkeleton
      | TypeNavigationItemSkeleton
      | TypePersonSkeleton
      | TypeSupportArticleSkeleton
      | TypeUniquePageSkeleton
    >
  >;
  editorialCallout?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<TypeCallToActionSkeleton | TypeFlexFragmentSkeleton>
  >;
}

export type TypeNavigationItemSkeleton = EntrySkeletonType<
  TypeNavigationItemFields,
  "navigationItem"
>;
export type TypeNavigationItem<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeNavigationItemSkeleton, Modifiers, Locales>;
