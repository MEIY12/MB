import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeContentHubSkeleton } from "./TypeContentHub";
import type { TypeLinkSkeleton } from "./TypeLink";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeDynamicCollectionFields {
  internalName?: EntryFieldTypes.Symbol;
  heading?: EntryFieldTypes.Symbol;
  introduction?: EntryFieldTypes.RichText;
  viewMoreLink?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<TypeContentHubSkeleton | TypeLinkSkeleton | TypeUniquePageSkeleton>
  >;
  collectionType?: EntryFieldTypes.Symbol<
    "📄 Blog Post" | "📄 Case Study" | "📄 Support Article" | "🗓️ Event"
  >;
  displayOrder?: EntryFieldTypes.Symbol<"Newest first" | "Oldest first">;
  theme?: EntryFieldTypes.Symbol<"Default" | "Emphasized" | "Subtle">;
}

export type TypeDynamicCollectionSkeleton = EntrySkeletonType<
  TypeDynamicCollectionFields,
  "dynamicCollection"
>;
export type TypeDynamicCollection<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeDynamicCollectionSkeleton, Modifiers, Locales>;
