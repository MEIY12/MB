import type {
  ChainModifiers,
  Entry,
  EntryFieldTypes,
  EntrySkeletonType,
  LocaleCode,
} from "contentful";

import type { TypeLocationSkeleton } from "./TypeLocation";
import type { TypeMediaWrapperSkeleton } from "./TypeMediaWrapper";
import type { TypeSeoSkeleton } from "./TypeSeo";

export interface TypeEventFields {
  internalName: EntryFieldTypes.Symbol;
  title?: EntryFieldTypes.Symbol;
  slug: EntryFieldTypes.Symbol;
  editorialThumbnail: EntryFieldTypes.EntryLink<TypeMediaWrapperSkeleton>;
  teaser: EntryFieldTypes.Text;
  eventLocation?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeLocationSkeleton>>;
  virtualEvent: EntryFieldTypes.Boolean;
  indexing?: EntryFieldTypes.Symbol<"Default" | "Hidden" | "Priority">;
  rsvpLink?: EntryFieldTypes.Symbol;
  eventStart: EntryFieldTypes.Date;
  duration?: EntryFieldTypes.Integer;
  eventDescription?: EntryFieldTypes.RichText;
  seoMetadata?: EntryFieldTypes.EntryLink<TypeSeoSkeleton>;
}

export type TypeEventSkeleton = EntrySkeletonType<TypeEventFields, "event">;
export type TypeEvent<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeEventSkeleton, Modifiers, Locales>;
