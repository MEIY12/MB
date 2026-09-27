import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeAlertSkeleton } from "./TypeAlert";
import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypeSeoSkeleton } from "./TypeSeo";

export interface TypeLocationFields {
  internalName: EntryFieldTypes.Symbol;
  locationName: EntryFieldTypes.Symbol;
  slug: EntryFieldTypes.Symbol;
  editorialThumbnail?: EntryFieldTypes.EntryLink<TypeMediaWrapperSkeleton>;
  alert?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeAlertSkeleton>>;
  address?: EntryFieldTypes.Location;
  phone?: EntryFieldTypes.Symbol;
  email?: EntryFieldTypes.Symbol;
  operatingHours?: EntryFieldTypes.Object;
  seoMetadata?: EntryFieldTypes.EntryLink<TypeSeoSkeleton>;
}

export type TypeLocationSkeleton = EntrySkeletonType<TypeLocationFields, "location">;
export type TypeLocation<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeLocationSkeleton, Modifiers, Locales>;
