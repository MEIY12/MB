import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeLinkSkeleton } from "./TypeLink";

export interface TypeFlexFragmentFields {
  internalName?: EntryFieldTypes.Symbol;
  heading?: EntryFieldTypes.Symbol;
  body?: EntryFieldTypes.RichText;
  link?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeLinkSkeleton>>;
}

export type TypeFlexFragmentSkeleton = EntrySkeletonType<TypeFlexFragmentFields, "flexFragment">;
export type TypeFlexFragment<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeFlexFragmentSkeleton, Modifiers, Locales>;
