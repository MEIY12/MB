import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

export interface TypeFactoidFields {
  internalName?: EntryFieldTypes.Symbol;
  unit?: EntryFieldTypes.Symbol;
  label?: EntryFieldTypes.Symbol;
}

export type TypeFactoidSkeleton = EntrySkeletonType<TypeFactoidFields, "factoid">;
export type TypeFactoid<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeFactoidSkeleton, Modifiers, Locales>;
