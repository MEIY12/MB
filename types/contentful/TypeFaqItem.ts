import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

export interface TypeFaqItemFields {
  internalName?: EntryFieldTypes.Symbol;
  question?: EntryFieldTypes.Symbol;
  answer?: EntryFieldTypes.RichText;
}

export type TypeFaqItemSkeleton = EntrySkeletonType<TypeFaqItemFields, "faqItem">;
export type TypeFaqItem<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeFaqItemSkeleton, Modifiers, Locales>;
