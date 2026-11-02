# Content Types and TypeScript

This document explains how Contentful content types become TypeScript types in your application.

## What Are Content Types?

In Contentful, a **content type** is like a template that defines the structure of your content. For example, a "Blog Post" content type might have:

- `title` (short text)
- `publishDate` (date)
- `body` (rich text)
- `author` (reference to a Person)

When you create content in Contentful, you're creating **entries** based on these content types.

## Generated TypeScript Types

This project uses [`cf-content-types-generator`](https://github.com/contentful-userland/cf-content-types-generator) to generate TypeScript types from your Contentful schema. The generated types live in `types/contentful/`.

### Generating Types

When the content model changes in Contentful, regenerate the types:

```bash
bun run generate:types
```

This reads your Contentful schema and generates TypeScript definitions. Requires `CONTENTFUL_MANAGEMENT_API_TOKEN` in `.env`. Component registry `typename` values and generated skeleton IDs must match Contentful content type IDs (e.g. `dynamicCollection`, `factoid`, `mediaWrapper`).

Site settings are loaded by the `siteName` field via `DEFAULT_SETTINGS_NAME` in `lib/contentful/config.ts` (the entry's `internalName` is not used for the lookup).

### Anatomy of a Generated Type

Let's look at a generated type file:

```typescript
// types/contentful/TypeBlogPost.ts
import type { Entry, EntryFieldTypes, EntrySkeletonType } from "contentful";

// Field definitions - describes each field's type
export interface TypeBlogPostFields {
  internalName: EntryFieldTypes.Symbol; // Short text
  title: EntryFieldTypes.Symbol; // Short text
  publishDate: EntryFieldTypes.Date; // Date
  author?: EntryFieldTypes.Array<
    // Optional array of links
    EntryFieldTypes.EntryLink<TypePersonSkeleton>
  >;
  slug: EntryFieldTypes.Symbol;
  teaser: EntryFieldTypes.Text; // Long text
  body?: EntryFieldTypes.RichText; // Rich text
  seoMetadata?: EntryFieldTypes.EntryLink<TypeSeoSkeleton>;
}

// Skeleton type - combines fields with content type ID
export type TypeBlogPostSkeleton = EntrySkeletonType<TypeBlogPostFields, "blogPost">;

// Entry type - the full Contentful entry with fields + system metadata
export type TypeBlogPost<
  Modifiers extends ChainModifiers,
  Locales extends LocaleCode = LocaleCode,
> = Entry<TypeBlogPostSkeleton, Modifiers, Locales>;
```

### Understanding the Three Types

Each content type generates three types:

| Type              | Purpose                                  | Example                |
| ----------------- | ---------------------------------------- | ---------------------- |
| `TypeXxxFields`   | Defines the shape of the fields          | `TypeBlogPostFields`   |
| `TypeXxxSkeleton` | Combines fields with the content type ID | `TypeBlogPostSkeleton` |
| `TypeXxx`         | Full entry type with system metadata     | `TypeBlogPost`         |

### Common Field Types

| Contentful Field  | TypeScript Type                                       | Description           |
| ----------------- | ----------------------------------------------------- | --------------------- |
| Short text        | `EntryFieldTypes.Symbol`                              | Single-line text      |
| Long text         | `EntryFieldTypes.Text`                                | Multi-line text       |
| Rich text         | `EntryFieldTypes.RichText`                            | Formatted content     |
| Number (integer)  | `EntryFieldTypes.Integer`                             | Whole numbers         |
| Number (decimal)  | `EntryFieldTypes.Number`                              | Decimal numbers       |
| Date              | `EntryFieldTypes.Date`                                | ISO date string       |
| Boolean           | `EntryFieldTypes.Boolean`                             | true/false            |
| Reference         | `EntryFieldTypes.EntryLink<T>`                        | Link to another entry |
| References (many) | `EntryFieldTypes.Array<EntryFieldTypes.EntryLink<T>>` | Array of links        |
| Media             | `EntryFieldTypes.AssetLink`                           | Link to an asset      |

## Using Types in Components

Components use the `TypedEntry<T>` helper from the rendering system to get type-safe props:

```typescript
// components/blog-post/blog-post-generic-card.tsx
import type { TypedEntry } from "@/components/rendering";
import type { TypeBlogPostSkeleton } from "@/types/contentful";

type BlogPostGenericCardProps = TypedEntry<TypeBlogPostSkeleton>;

export function BlogPostGenericCard({ fields }: BlogPostGenericCardProps) {
  // fields is fully typed!
  const { title, slug, publishDate, teaser } = fields;

  return (
    <article>
      <h2>{title}</h2>
      <time>{publishDate}</time>
      <p>{teaser}</p>
    </article>
  );
}
```

### What `TypedEntry<T>` Provides

The `TypedEntry` helper extracts the fields from a Contentful entry skeleton:

```typescript
// From components/rendering/types.ts
export type TypedEntry<T extends EntrySkeletonType> = Entry<T, undefined, string>;
```

This gives you:

- `fields` - The content fields, fully typed
- `sys` - System metadata (ID, content type, creation date, etc.) — always present, no optional chaining needed

## Optional vs Required Fields

In Contentful, fields can be required or optional. This is reflected in the generated types:

```typescript
export interface TypeBlogPostFields {
  title: EntryFieldTypes.Symbol; // Required (no ?)
  body?: EntryFieldTypes.RichText; // Optional (has ?)
}
```

Always check optional fields before using them:

```typescript
function BlogPost({ fields }: BlogPostProps) {
  return (
    <article>
      <h1>{fields.title}</h1>
      {fields.body && <ContentfulRichText document={fields.body} />}
    </article>
  );
}
```

## Linked Entries

When an entry references another entry, the type reflects this:

```typescript
// A blog post can have authors
author?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypePersonSkeleton>>;
```

When you fetch the entry with `include` depth, the linked entries are resolved:

```typescript
function BlogPost({ fields }: BlogPostProps) {
  // authors is an array of Person entries (if resolved)
  const authors = fields.author;

  return (
    <div>
      {authors?.map((author) => {
        // Check if the link is resolved
        if (isContentfulEntry(author)) {
          return <span key={author.sys.id}>{author.fields.firstName}</span>;
        }
        return null;
      })}
    </div>
  );
}
```

## Common Pitfalls

### Forgetting to Regenerate Types

When you add or modify fields in Contentful, the TypeScript types won't update automatically. Run `bun run generate:types` after making changes.

### Accessing Unresolved Links

Contentful may return unresolved links (just the ID, not the full entry) if:

- The linked entry is unpublished
- The linked entry is deleted
- The `include` depth wasn't deep enough

Always use the `isContentfulEntry()` helper to check:

```typescript
import { isContentfulEntry } from "@/lib/contentful";

if (isContentfulEntry(fields.author)) {
  // Safe to access fields.author.fields
}
```

## Next Steps

- [Queries](./queries.md) - Learn how to fetch content from Contentful
- [Component Overview](../components/overview.md) - See how components render typed content
