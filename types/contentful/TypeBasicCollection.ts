import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeContentHubSkeleton } from "./TypeContentHub";
import type { TypeEventSkeleton } from "./TypeEvent";
import type { TypeFaqItemSkeleton } from "./TypeFaqItem";
import type { TypeFlexFragmentSkeleton } from "./TypeFlexFragment";
import type { TypeLinkSkeleton } from "./TypeLink";
import type { TypeNt_experienceSkeleton } from "./TypeNt_experience";
import type { TypeSupportArticleSkeleton } from "./TypeSupportArticle";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeBasicCollectionFields {
  internalName: EntryFieldTypes.Symbol;
  layout: EntryFieldTypes.Symbol<"Accordion" | "Grid" | "Tabs">;
  heading?: EntryFieldTypes.Symbol;
  introduction?: EntryFieldTypes.RichText;
  viewMoreLink?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<TypeContentHubSkeleton | TypeLinkSkeleton | TypeUniquePageSkeleton>
  >;
  items: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      | TypeEventSkeleton
      | TypeFaqItemSkeleton
      | TypeFlexFragmentSkeleton
      | TypeSupportArticleSkeleton
    >
  >;
  nt_experiences?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeNt_experienceSkeleton>>;
}

export type TypeBasicCollectionSkeleton = EntrySkeletonType<
  TypeBasicCollectionFields,
  "basicCollection"
>;
export type TypeBasicCollection<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeBasicCollectionSkeleton, Modifiers, Locales>;
