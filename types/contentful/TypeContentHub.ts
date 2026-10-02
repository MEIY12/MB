import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeBannerSkeleton } from "./TypeBanner";
import type { TypeBlogPostSkeleton } from "./TypeBlogPost";
import type { TypeCallToActionSkeleton } from "./TypeCallToAction";
import type { TypeCaseStudySkeleton } from "./TypeCaseStudy";
import type { TypeLocationSkeleton } from "./TypeLocation";
import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypePersonSkeleton } from "./TypePerson";
import type { TypeSeoSkeleton } from "./TypeSeo";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeContentHubFields {
  internalName: EntryFieldTypes.Symbol;
  seoMetadata?: EntryFieldTypes.EntryLink<TypeSeoSkeleton>;
  parent?: EntryFieldTypes.EntryLink<TypeUniquePageSkeleton>;
  title: EntryFieldTypes.Symbol;
  slug: EntryFieldTypes.Symbol;
  teaser?: EntryFieldTypes.Text;
  editorialThumbnail: EntryFieldTypes.EntryLink<TypeMediaWrapperSkeleton>;
  hero?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      | TypeBannerSkeleton
      | TypeBlogPostSkeleton
      | TypeCallToActionSkeleton
      | TypeCaseStudySkeleton
      | TypeLocationSkeleton
      | TypePersonSkeleton
      | TypeUniquePageSkeleton
    >
  >;
  content: EntryFieldTypes.Symbol<
    | "👤 Person"
    | "📄 Blog Post"
    | "📄 Case Study"
    | "📄 Support Article"
    | "📍 Location"
    | "🗓️ Event"
  >;
  displayOrder?: EntryFieldTypes.Symbol<"Newest first" | "Oldest first">;
}

export type TypeContentHubSkeleton = EntrySkeletonType<TypeContentHubFields, "contentHub">;
export type TypeContentHub<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeContentHubSkeleton, Modifiers, Locales>;
