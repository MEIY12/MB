# Fetching Data from Contentful

This document explains how to fetch content from Contentful using the query functions in `lib/contentful/queries.ts`.

## Dedup Within a Page Load

All query functions are wrapped with React's `cache()` function. This dedupes duplicate fetches **within a single page load** (not between requests):

```typescript
import { cache } from "react";

export const getContentBySlug = cache(async (contentType, slug, locale, preview) => {
  // This function is automatically deduped within a single request
});
```

### What This Means

If the same data is needed in multiple places during a single request (e.g., in both `layout.tsx` and `page.tsx`), the API is only called once:

```typescript
// layout.tsx
const settings = await getSettingsByName("Contentful Jumpstart", "en-US");

// page.tsx (same page load)
const settings = await getSettingsByName("Contentful Jumpstart", "en-US");
// ^ Reuses the result from layout.tsx, no duplicate API call
```

## Core Query Functions

### Fetching by Slug

The most common way to fetch content is by slug:

```typescript
import { getContentBySlug } from "@/lib/contentful";

// Fetch a blog post by its slug
const post = await getContentBySlug("blogPost", "my-first-post", "en-US");

// With preview mode for draft content
const draftPost = await getContentBySlug("blogPost", "my-first-post", "en-US", true);
```

### Fetching by ID

When you have a Contentful entry ID:

```typescript
import { getContentById } from "@/lib/contentful";

const entry = await getContentById("abc123", "en-US");
```

### Fetching Settings and Microcopy

Global settings and microcopy (UI strings) have dedicated functions. See the [Global Settings and Microcopy](../patterns/global-settings.md) documentation for details on how to use these in components.

```typescript
import { getMicrocopy, getSettingsByName } from "@/lib/contentful";

// Global settings (navigation, footer, default SEO, etc.)
const settings = await getSettingsByName("Contentful Jumpstart", "en-US");

// Microcopy entries (labels, button text, etc.)
const microcopy = await getMicrocopy("en-US");
```

## Path Resolution

For pages with hierarchical URLs (nested pages), use path resolution functions.

### Understanding Parent Chains

In the provided content model, unique pages and content hubs can have a `parent` field that references another page. This creates a hierarchy:

```
Home (slug: "home")
  └── Products (slug: "products", parent: Home)
       └── Featured (slug: "featured", parent: Products)
```

The URL for "Featured" would be: `/products/featured`

### Fetching by Path with `getPageByPath`

The `getPageByPath` function is the primary way to resolve a URL to content. It handles the complexity of matching paths against hierarchical content when parent pattern is used.

```typescript
import { getPageByPath } from "@/lib/contentful";

// URL: /products/featured
const result = await getPageByPath(["products", "featured"], "en-US");

if (result) {
  console.log(result.contentType); // "uniquePage" or "contentHub"
  console.log(result.entry); // The Contentful entry
}
```

#### How It Works

1. **Extracts the final slug** from the path segments (e.g., "featured" from `/products/featured`)
2. **Queries both content types** (`uniquePage` and `contentHub`) in parallel for entries with that slug
3. **Verifies the parent chain** - multiple entries might have the same slug, but only one will have the correct parent hierarchy
4. **Returns the match** with its content type, or `null` if no match

#### Why Parent Chain Verification?

Consider this scenario:

```
/services/consulting   (uniquePage: slug="consulting", parent=services)
/careers/consulting    (uniquePage: slug="consulting", parent=careers)
```

Both pages have `slug="consulting"`, but `getPageByPath(["services", "consulting"])` correctly returns only the first one by verifying the parent chain.

#### Priority: uniquePage vs contentHub

If both a `uniquePage` and `contentHub` exist at the same path, `uniquePage` takes priority. This allows you to "override" a content hub with a custom page.

#### The Catch-All Route Pattern

This function is typically used in a catch-all route:

```typescript
// app/[locale]/[[...slug]]/page.tsx
export default async function Page({ params }) {
  const { locale, slug = ["home"] } = await params;
  const { isEnabled: preview } = await draftMode();

  const result = await getPageByPath(slug, locale, preview);

  if (!result) {
    notFound();
  }

  return <ComponentResolver data={result.entry} layoutType="page" />;
}
```

## Listing Content

For content types that include listings (content hub, dynamic listing collection etc.):

```typescript
import { getListingContent } from "@/lib/contentful";

const { entries, total } = await getListingContent({
  // Emoji-prefixed content-type display names as authored in Contentful.
  // Use `getDisplayNameForContentType(id)` to convert a plain id.
  dynamicContent: ["📄 Blog Post", "📄 Case Study"],
  displayOrder: "Newest first",
  orderByField: "fields.publishDate", // optional; sort by an arbitrary field
  locale: "en-US",
  limit: 12,
  skip: 0, // For pagination
});
```

### Pagination

Use `skip` and `limit` for pagination:

```typescript
// Page 1
const page1 = await getListingContent({ ..., limit: 12, skip: 0 });

// Page 2
const page2 = await getListingContent({ ..., limit: 12, skip: 12 });

// Page 3
const page3 = await getListingContent({ ..., limit: 12, skip: 24 });
```

## Recent Entries

For "related content" sections:

```typescript
import { getRecentEntriesByContentType } from "@/lib/contentful";

const recentPosts = await getRecentEntriesByContentType({
  contentType: "blogPost",
  limit: 3,
  locale: "en-US",
  excludeSlug: "current-post", // Don't include the current page
  orderBy: "-fields.publishDate",
});
```

## Query Parameters

### Include Depth

When fetching entries, Contentful can resolve linked entries. The `include` parameter controls how deep:

```typescript
const entries = await client.getEntries({
  content_type: "blogPost",
  include: 3, // Resolve links 3 levels deep
});
```

| Include | What Gets Resolved               | Typical use in this repo        |
| ------- | -------------------------------- | ------------------------------- |
| 0       | No linked entries (just IDs)     | —                               |
| 1       | Direct links                     | Slug lists, author lookups      |
| 2       | Links of links                   | SEO metadata on sitemap entries |
| 3       | Three levels deep                | Listing cards, related content  |
| 10      | Maximum depth (Contentful limit) | Full pages, parent chains       |

Include depth is set inline per query in `queries.ts` based on how deep linked content must be resolved for that fetch.

### Select Fields

For performance, you can fetch only specific fields:

```typescript
const entries = await client.getEntries({
  content_type: "blogPost",
  select: ["fields.slug", "fields.title"], // Only these fields
});
```

### Ordering

Sort entries by field values:

```typescript
const entries = await client.getEntries({
  content_type: "blogPost",
  order: ["-fields.publishDate"], // Minus sign = descending
});
```

## Error Handling

Query functions distinguish **missing content** from **API failures**:

| Situation                                | Published mode                           | Preview mode                                  |
| ---------------------------------------- | ---------------------------------------- | --------------------------------------------- |
| No matching entry                        | `null` / `[]` → route calls `notFound()` | Same                                          |
| Misconfigured env, network, or API error | Throws → 500                             | Logs `[Contentful Preview]`, returns fallback |

`getLocales()` is an exception: on any error it returns `[DEFAULT_LOCALE]` so middleware locale redirects keep working. Content queries will still fail when entries are fetched.

In your components, always handle the `null` case for missing content:

```typescript
const post = await getContentBySlug("blogPost", slug, locale, preview);

if (!post) {
  notFound();
}
```

## Sitemap helpers

Sitemap generation uses dedicated helpers that return entries with SEO metadata (`robotsNoIndex`, `sitemap` flags) so `app/sitemap.ts` can filter them. These are the only path-oriented fetchers in the module — routes themselves resolve slugs at request time under `force-dynamic`, so `generateStaticParams` is intentionally not used.

```typescript
import { getSitemapEntriesForContentType, getSitemapPageEntries } from "@/lib/contentful";

const blogEntries = await getSitemapEntriesForContentType("blogPost");
const pageEntries = await getSitemapPageEntries(); // uniquePage + contentHub, deduped
```

### Available Sitemap Functions

| Function                                | Returns                                                               |
| --------------------------------------- | --------------------------------------------------------------------- |
| `getSitemapEntriesForContentType(type)` | Dynamic-content entries (all locales) with slug + SEO data            |
| `getSitemapPageEntries()`               | uniquePage + contentHub entries (all locales) with path + SEO data    |
| `getHumanSitemapEntries(locale)`        | Grouped entries for the human-readable `/sitemap` page                |
| `paginateContentful(fetcher)`           | Generic pagination loop; wrap any Contentful query to fetch all pages |

## Common Patterns

### Fetching Page Content with Related Data

```typescript
async function getPageData(slug: string, locale: string) {
  const [page, settings, relatedPosts] = await Promise.all([
    getContentBySlug("blogPost", slug, locale),
    getSettingsByName("Contentful Jumpstart", locale),
    getRecentEntriesByContentType({
      contentType: "blogPost",
      limit: 3,
      locale,
      excludeSlug: slug,
    }),
  ]);

  return { page, settings, relatedPosts };
}
```

### Checking Preview Mode

```typescript
import { draftMode } from "next/headers";

export default async function Page({ params }) {
  const { isEnabled: preview } = await draftMode();

  const post = await getContentBySlug(
    "blogPost",
    params.slug,
    params.locale,
    preview // Pass preview mode to the query
  );
}
```

## Common Pitfalls

### Not Handling Null Returns

Query functions can return `null` if content isn't found. Always check:

```typescript
const post = await getContentBySlug("blogPost", slug, locale);
if (!post) {
  notFound();
}
```

### Forgetting Preview Mode

When building preview functionality, make sure to pass `preview: true`:

```typescript
// This only shows published content
const post = await getContentBySlug("blogPost", slug, locale);

// This shows draft content too
const post = await getContentBySlug("blogPost", slug, locale, true);
```

### Over-fetching Data

Use `select` to fetch only the fields you need, especially for listings:

```typescript
// Fetches everything (slower)
const entries = await client.getEntries({ content_type: "blogPost" });

// Fetches only what's needed (faster)
const entries = await client.getEntries({
  content_type: "blogPost",
  select: ["fields.slug", "fields.title", "fields.teaser"],
});
```

## Next Steps

- [Component Overview](../components/overview.md) - Learn how components render fetched content
- [Layout System](../components/layouts.md) - How to render collections in grids, carousels, etc.
- [Adding Components](../components/adding-components.md) - Create your own content components
