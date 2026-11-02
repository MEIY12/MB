import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeNt_experienceSkeleton } from "./TypeNt_experience";

export interface TypeAlertFields {
  internalName?: EntryFieldTypes.Symbol;
  type?: EntryFieldTypes.Text<"Caution" | "Default" | "Informational" | "Warning">;
  heading?: EntryFieldTypes.Symbol;
  message?: EntryFieldTypes.RichText;
  nt_experiences?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeNt_experienceSkeleton>>;
}

export type TypeAlertSkeleton = EntrySkeletonType<TypeAlertFields, "alert">;
export type TypeAlert<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeAlertSkeleton, Modifiers, Locales>;
