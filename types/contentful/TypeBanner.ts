import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeBlogPostSkeleton } from "./TypeBlogPost";
import type { TypeCaseStudySkeleton } from "./TypeCaseStudy";
import type { TypeContentHubSkeleton } from "./TypeContentHub";
import type { TypeEventSkeleton } from "./TypeEvent";
import type { TypeLinkSkeleton } from "./TypeLink";
import type { TypeLocationSkeleton } from "./TypeLocation";
import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypeNt_experienceSkeleton } from "./TypeNt_experience";
import type { TypePersonSkeleton } from "./TypePerson";
import type { TypeSupportArticleSkeleton } from "./TypeSupportArticle";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeBannerFields {
  internalName?: EntryFieldTypes.Symbol;
  theme?: EntryFieldTypes.Symbol<"Default" | "Emphasized" | "Inherit" | "Subtle">;
  heading?: EntryFieldTypes.Symbol;
  body?: EntryFieldTypes.RichText;
  media?: EntryFieldTypes.EntryLink<TypeMediaWrapperSkeleton>;
  link?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      | TypeBlogPostSkeleton
      | TypeCaseStudySkeleton
      | TypeContentHubSkeleton
      | TypeEventSkeleton
      | TypeLinkSkeleton
      | TypeLocationSkeleton
      | TypePersonSkeleton
      | TypeSupportArticleSkeleton
      | TypeUniquePageSkeleton
    >
  >;
  contentPosition?: EntryFieldTypes.Symbol<
    | "bottom-center"
    | "bottom-left"
    | "bottom-right"
    | "middle-center"
    | "middle-left"
    | "middle-right"
    | "top-center"
    | "top-left"
    | "top-right"
  >;
  mediaPosition?: EntryFieldTypes.Symbol<"Background" | "Left Half" | "Right Half">;
  size?: EntryFieldTypes.Symbol<"Full Height" | "Large" | "Medium" | "Small">;
  nt_experiences?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeNt_experienceSkeleton>>;
}

export type TypeBannerSkeleton = EntrySkeletonType<TypeBannerFields, "banner">;
export type TypeBanner<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeBannerSkeleton, Modifiers, Locales>;
