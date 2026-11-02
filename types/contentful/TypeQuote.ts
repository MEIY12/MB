import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeOrganizationSkeleton } from "./TypeOrganization";
import type { TypePersonSkeleton } from "./TypePerson";

export interface TypeQuoteFields {
  internalName?: EntryFieldTypes.Symbol;
  quote?: EntryFieldTypes.Text;
  attribution?: EntryFieldTypes.Array<
    EntryFieldTypes.EntryLink<TypeOrganizationSkeleton | TypePersonSkeleton>
  >;
}

export type TypeQuoteSkeleton = EntrySkeletonType<TypeQuoteFields, "quote">;
export type TypeQuote<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeQuoteSkeleton, Modifiers, Locales>;
