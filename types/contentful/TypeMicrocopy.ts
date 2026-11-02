import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

export interface TypeMicrocopyFields {
  internalName?: EntryFieldTypes.Symbol;
  key?: EntryFieldTypes.Symbol;
  value?: EntryFieldTypes.Text;
  description?: EntryFieldTypes.Text;
}

export type TypeMicrocopySkeleton = EntrySkeletonType<TypeMicrocopyFields, "microcopy">;
export type TypeMicrocopy<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeMicrocopySkeleton, Modifiers, Locales>;
