import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

export interface TypeOrganizationFields {
  internalName?: EntryFieldTypes.Symbol;
  name?: EntryFieldTypes.Symbol;
  logo?: EntryFieldTypes.AssetLink;
  brandColor?: EntryFieldTypes.Object;
  organizationSize?: EntryFieldTypes.Symbol<"0-50" | "1000+" | "201-500" | "501-1000" | "51-200">;
  industries?: EntryFieldTypes.Array<
    EntryFieldTypes.Symbol<"Industry A" | "Industry B" | "Industry C">
  >;
  headquarters?: EntryFieldTypes.Symbol<
    "Asia Pacific" | "EMEA" | "Latin America" | "North America"
  >;
}

export type TypeOrganizationSkeleton = EntrySkeletonType<TypeOrganizationFields, "organization">;
export type TypeOrganization<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeOrganizationSkeleton, Modifiers, Locales>;
