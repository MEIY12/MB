import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

export interface TypeSeoFields {
  internalName?: EntryFieldTypes.Symbol;
  siteSearchTerms?: EntryFieldTypes.Array<EntryFieldTypes.Symbol>;
  sitemap?: EntryFieldTypes.Boolean;
  ogTitle?: EntryFieldTypes.Symbol;
  ogDescription?: EntryFieldTypes.Text;
  ogImage?: EntryFieldTypes.AssetLink;
  ogImageAltText?: EntryFieldTypes.Symbol;
  ogType?: EntryFieldTypes.Text<"Article" | "Music" | "Product" | "Profile" | "Video" | "Website">;
  robotsNoIndex?: EntryFieldTypes.Boolean;
  robotsNoFollow?: EntryFieldTypes.Boolean;
  robotsNoArchive?: EntryFieldTypes.Boolean;
  robotsUnavailableAfter?: EntryFieldTypes.Date;
}

export type TypeSeoSkeleton = EntrySkeletonType<TypeSeoFields, "seo">;
export type TypeSeo<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeSeoSkeleton, Modifiers, Locales>;
