import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeBlogPostSkeleton } from "./TypeBlogPost";
import type { TypeEventSkeleton } from "./TypeEvent";
import type { TypeFactoidSkeleton } from "./TypeFactoid";
import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypeOrganizationSkeleton } from "./TypeOrganization";
import type { TypeQuoteSkeleton } from "./TypeQuote";
import type { TypeSeoSkeleton } from "./TypeSeo";
import type { TypeUniquePageSkeleton } from "./TypeUniquePage";

export interface TypeCaseStudyFields {
  internalName: EntryFieldTypes.Symbol;
  customer: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeOrganizationSkeleton>>;
  title: EntryFieldTypes.Symbol;
  slug: EntryFieldTypes.Symbol;
  editorialThumbnail: EntryFieldTypes.EntryLink<TypeMediaWrapperSkeleton>;
  challenge: EntryFieldTypes.Text;
  outcome: EntryFieldTypes.Text;
  metrics?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeFactoidSkeleton>>;
  customerQuote?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeQuoteSkeleton>>;
  editorializedStory: EntryFieldTypes.RichText;
  relatedContent?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<
      TypeBlogPostSkeleton | TypeCaseStudySkeleton | TypeEventSkeleton | TypeUniquePageSkeleton
    >
  >;
  seoMetadata?: EntryFieldTypes.EntryLink<TypeSeoSkeleton>;
}

export type TypeCaseStudySkeleton = EntrySkeletonType<TypeCaseStudyFields, "caseStudy">;
export type TypeCaseStudy<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeCaseStudySkeleton, Modifiers, Locales>;
