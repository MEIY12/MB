import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

export interface TypeAlertFields {
  internalName: EntryFieldTypes.Symbol;
  type: EntryFieldTypes.Text<"Caution" | "Default" | "Informational" | "Warning">;
  heading?: EntryFieldTypes.Symbol;
  message: EntryFieldTypes.RichText;
}

export type TypeAlertSkeleton = EntrySkeletonType<TypeAlertFields, "alert">;
export type TypeAlert<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeAlertSkeleton, Modifiers, Locales>;
