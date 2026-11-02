import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypeOrganizationSkeleton } from "./TypeOrganization";
import type { TypeSeoSkeleton } from "./TypeSeo";

export interface TypePersonFields {
  internalName: EntryFieldTypes.Symbol;
  slug: EntryFieldTypes.Symbol;
  avatar?: EntryFieldTypes.EntryLink<TypeMediaWrapperSkeleton>;
  firstName?: EntryFieldTypes.Symbol;
  lastName?: EntryFieldTypes.Symbol;
  role?: EntryFieldTypes.Symbol;
  company?: EntryFieldTypes.EntryLink<TypeOrganizationSkeleton>;
  shortBio?: EntryFieldTypes.Text;
  bio?: EntryFieldTypes.RichText;
  personalWebsite?: EntryFieldTypes.Symbol;
  linkedIn?: EntryFieldTypes.Symbol;
  youTube?: EntryFieldTypes.Symbol;
  instagram?: EntryFieldTypes.Symbol;
  xFormallyTwitter?: EntryFieldTypes.Symbol;
  github?: EntryFieldTypes.Symbol;
  discord?: EntryFieldTypes.Symbol;
  email?: EntryFieldTypes.Symbol;
  seoMetadata?: EntryFieldTypes.EntryLink<TypeSeoSkeleton>;
}

export type TypePersonSkeleton = EntrySkeletonType<TypePersonFields, "person">;
export type TypePerson<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypePersonSkeleton, Modifiers, Locales>;
