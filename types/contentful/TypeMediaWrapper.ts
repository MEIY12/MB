import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

export interface TypeMediaWrapperFields {
  internalName?: EntryFieldTypes.Symbol;
  image?: EntryFieldTypes.AssetLink;
  focalPoint?: EntryFieldTypes.Object;
  textOverlay?: EntryFieldTypes.Symbol<"Align center" | "Align left" | "Align right">;
  accentColor?: EntryFieldTypes.Object;
  caption?: EntryFieldTypes.Symbol;
  altText?: EntryFieldTypes.Symbol;
}

export type TypeMediaWrapperSkeleton = EntrySkeletonType<TypeMediaWrapperFields, "mediaWrapper">;
export type TypeMediaWrapper<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeMediaWrapperSkeleton, Modifiers, Locales>;
