import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeFaqItemSkeleton } from "./TypeFaqItem";
import type { TypeSeoSkeleton } from "./TypeSeo";

export interface TypeSupportArticleFields {
  internalName?: EntryFieldTypes.Symbol;
  title: EntryFieldTypes.Symbol;
  slug: EntryFieldTypes.Symbol;
  teaser?: EntryFieldTypes.Text;
  body?: EntryFieldTypes.RichText;
  frequentlyAskedQuestions?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeFaqItemSkeleton>>;
  seoMetadata?: EntryFieldTypes.EntryLink<TypeSeoSkeleton>;
}

export type TypeSupportArticleSkeleton = EntrySkeletonType<
  TypeSupportArticleFields,
  "supportArticle"
>;
export type TypeSupportArticle<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeSupportArticleSkeleton, Modifiers, Locales>;
