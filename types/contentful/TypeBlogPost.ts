import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeCaseStudySkeleton } from "./TypeCaseStudy";
import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypePersonSkeleton } from "./TypePerson";
import type { TypeSeoSkeleton } from "./TypeSeo";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeBlogPostFields {
  internalName: EntryFieldTypes.Symbol;
  title: EntryFieldTypes.Symbol;
  publishDate: EntryFieldTypes.Date;
  author?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypePersonSkeleton>>;
  slug: EntryFieldTypes.Symbol;
  teaser: EntryFieldTypes.Text;
  editorialThumbnail: EntryFieldTypes.EntryLink<TypeMediaWrapperSkeleton>;
  body?: EntryFieldTypes.RichText;
  relatedContent?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<TypeBlogPostSkeleton | TypeCaseStudySkeleton | TypeUniquePageSkeleton>
  >;
  seoMetadata?: EntryFieldTypes.EntryLink<TypeSeoSkeleton>;
}

export type TypeBlogPostSkeleton = EntrySkeletonType<TypeBlogPostFields, "blogPost">;
export type TypeBlogPost<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeBlogPostSkeleton, Modifiers, Locales>;
