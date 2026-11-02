import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

export interface TypeDisclaimerFields {
  internalName?: EntryFieldTypes.Symbol;
  title?: EntryFieldTypes.Symbol;
  start?: EntryFieldTypes.Date;
  end?: EntryFieldTypes.Date;
  message?: EntryFieldTypes.RichText;
}

export type TypeDisclaimerSkeleton = EntrySkeletonType<TypeDisclaimerFields, "disclaimer">;
export type TypeDisclaimer<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeDisclaimerSkeleton, Modifiers, Locales>;
