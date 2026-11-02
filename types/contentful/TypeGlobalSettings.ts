import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeAlertSkeleton } from "./TypeAlert";
import type { TypeFlexFragmentSkeleton } from "./TypeFlexFragment";
import type { TypeLinkSkeleton } from "./TypeLink";
import type { TypeNavigationItemSkeleton } from "./TypeNavigationItem";
import type { TypeSeoSkeleton } from "./TypeSeo";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeGlobalSettingsFields {
  internalName?: EntryFieldTypes.Symbol;
  siteName?: EntryFieldTypes.Symbol;
  domain?: EntryFieldTypes.Symbol;
  logo?: EntryFieldTypes.AssetLink;
  announcement?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeAlertSkeleton>>;
  primaryNavigation?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      TypeLinkSkeleton | TypeNavigationItemSkeleton | TypeUniquePageSkeleton
    >
  >;
  secondaryNavigation?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      TypeLinkSkeleton | TypeNavigationItemSkeleton | TypeUniquePageSkeleton
    >
  >;
  footerNavigation?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      TypeLinkSkeleton | TypeNavigationItemSkeleton | TypeUniquePageSkeleton
    >
  >;
  legalNavigation?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      | TypeFlexFragmentSkeleton
      | TypeLinkSkeleton
      | TypeNavigationItemSkeleton
      | TypeUniquePageSkeleton
    >
  >;
  mobileNavigation?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<TypeLinkSkeleton | TypeNavigationItemSkeleton>
  >;
  systemPages?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeUniquePageSkeleton>>;
  defaultSeoMetadata?: EntryFieldTypes.EntryLink<TypeSeoSkeleton>;
  copyright?: EntryFieldTypes.Symbol;
}

export type TypeGlobalSettingsSkeleton = EntrySkeletonType<
  TypeGlobalSettingsFields,
  "globalSettings"
>;
export type TypeGlobalSettings<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeGlobalSettingsSkeleton, Modifiers, Locales>;
