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

export interface TypeCallToActionFields {
  internalName: EntryFieldTypes.Symbol;
  theme: EntryFieldTypes.Symbol<"Default" | "Emphasized" | "Inherit" | "Subtle">;
  editorialThumbnail: EntryFieldTypes.EntryLink<TypeMediaWrapperSkeleton>;
  heading?: EntryFieldTypes.Symbol;
  body?: EntryFieldTypes.RichText;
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
  nt_experiences?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeNt_experienceSkeleton>>;
}

export type TypeCallToActionSkeleton = EntrySkeletonType<TypeCallToActionFields, "callToAction">;
export type TypeCallToAction<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeCallToActionSkeleton, Modifiers, Locales>;
