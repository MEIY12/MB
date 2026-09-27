# SEO and Metadata

This document explains how SEO metadata works in this project, including the fallback system that ensures pages always have sensible defaults.

## Overview

SEO metadata comes from Contentful via a `seo` content type. Each content entry can have its own SEO metadata, but if fields are missing, the system falls back to global defaults.

## The Fallback System

SEO works in layers, with more specific values overriding less specific ones:

```
Entry SEO → Global Default SEO → Hardcoded Defaults
```

For example, if a blog post has a custom `ogTitle` but no `ogDescription`:

1. `ogTitle` comes from the blog post's SEO entry
2. `ogDescription` falls back to global settings
3. Any remaining missing fields use hardcoded defaults

## How It Works

The `buildMetadata` function in `lib/contentful/seo.ts` handles this layering:

```typescript
import { buildMetadata } from "@/lib/contentful/seo";

// In a page component
export async function generateMetadata({ params }) {
  const post = await getContentBySlug("blogPost", params.slug, params.locale);
  const settings = await getSettingsByName("Contentful Jumpstart", params.locale);

  return buildMetadata({
    entrySeo: post?.fields.seoMetadata, // Entry-specific SEO
    defaultSeo: settings?.fields.defaultSeoMetadata, // Global fallback
    entryTitle: post?.fields.title, // Page title
    siteName: settings?.fields.siteName, // Site name for title suffix
  });
}
```

## Available SEO Fields

The `seo` content type in Contentful and how each field is used:

| Field                    | Contentful label          | Used in page metadata? | Maps to                                               |
| ------------------------ | ------------------------- | ---------------------- | ----------------------------------------------------- |
| `internalName`           | Internal name             | No                     | CMS identification only                               |
| `siteSearchTerms`        | Site search terms         | Yes                    | `<meta name="keywords">`                              |
| `sitemap`                | Sitemap                   | No                     | Human-readable sitemap inclusion (`/sitemap` route)   |
| `ogTitle`                | OG: Title                 | Yes                    | Open Graph / Twitter title (falls back to page title) |
| `ogDescription`          | OG: Description           | Yes                    | `<meta name="description">`, OG description           |
| `ogImage`                | OG: Image                 | Yes                    | `og:image`, Twitter card image                        |
| `ogImageAltText`         | OG: Image alt text        | Yes                    | `og:image:alt`                                        |
| `ogType`                 | OG: Type                  | Yes                    | `og:type`                                             |
| `robotsNoIndex`          | Robots: No index          | Yes                    | `robots` index directive                              |
| `robotsNoFollow`         | Robots: No follow         | Yes                    | `robots` follow directive                             |
| `robotsNoArchive`        | Robots: No archive        | Yes                    | `robots` noarchive directive                          |
| `robotsUnavailableAfter` | Robots: Unavailable after | Yes                    | `robots` unavailable_after directive                  |

**Keywords:** Fill **Site search terms** on the SEO entry. Values map to `<meta name="keywords">` with entry → global default fallback.

Per-field fallback: entry SEO → global default SEO (from Global Settings). Empty strings and empty arrays on the entry do not block defaults.

## The `buildMetadata` Function

This function constructs a Next.js `Metadata` object from Contentful SEO entries:

```typescript
export function buildMetadata({
  entrySeo,
  defaultSeo,
  entryTitle,
  siteName,
}: BuildMetadataOptions = {}): Metadata {
  // Page title with site name suffix
  const title = entryTitle && siteName ? `${entryTitle} | ${siteName}` : entryTitle;

  // Each field falls back: entrySeo → defaultSeo (empty strings/arrays fall through)
  const description = getSeoField(entrySeo, defaultSeo, "ogDescription");
  const ogImage = getSeoField(entrySeo, defaultSeo, "ogImage");

  // ... builds complete Metadata object
}
```

### Output Structure

The function returns a Next.js `Metadata` object:

```typescript
{
  title: "Blog Post Title | Contentful Jumpstart",
  description: "The meta description",
  keywords: ["keyword1", "keyword2"],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Blog Post Title",
    description: "The meta description",
    type: "article",
    siteName: "Contentful Jumpstart",
    images: [{ url: "...", alt: "...", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog Post Title",
    description: "The meta description",
    images: ["..."],
  },
}
```

## OG Image Optimization

Open Graph images are automatically optimized for social sharing:

```typescript
// Images are resized to optimal dimensions
const OG_IMAGE_WIDTH = 1200;
const OG_IMAGE_HEIGHT = 630;

function buildOgImageUrl(baseUrl: string): string {
  const url = new URL(baseUrl);
  url.searchParams.set("w", "1200");
  url.searchParams.set("h", "630");
  url.searchParams.set("fit", "fill");
  url.searchParams.set("f", "center");
  url.searchParams.set("fm", "jpg");
  url.searchParams.set("q", "85");
  return url.toString();
}
```

This ensures consistent, properly-sized images across all social platforms.

## Setting Up Default SEO

In Contentful, create a `seo` entry with your default values:

1. Create a `seo` entry with sensible defaults:
   - Default title: Your site tagline
   - Default description: General site description
   - Default OG image: Your logo or brand image

2. Link it to your `globalSettings` entry in the `defaultSeoMetadata` field

3. All pages will now inherit these values unless they specify their own

## Robots Directives

Control how search engines interact with your pages:

```typescript
// Page-specific: Don't index this page
entrySeo.fields.robotsNoIndex = true;

// Result in Metadata:
robots: {
  index: false,  // Search engines won't index
  follow: true,  // But will still follow links
}
```

### Common Use Cases

| Scenario            | noIndex | noFollow | noArchive |
| ------------------- | ------- | -------- | --------- |
| Normal page         | false   | false    | false     |
| Preview/draft       | true    | false    | false     |
| Login page          | true    | true     | false     |
| Time-sensitive deal | false   | false    | true      |
| Internal tools      | true    | true     | true      |

## Usage in Pages

### Content Type Pages

Use `buildContentPageMetadata` from `lib/contentful/page-helpers.ts` for slug routes. It fetches the entry and global settings, returns empty metadata when the entry does not exist, and delegates to `buildMetadata` for SEO layering.

```typescript
// app/[locale]/blog/[slug]/page.tsx
import type { Metadata } from "next";
import { draftMode } from "next/headers";

import { buildContentPageMetadata } from "@/lib/contentful";

export async function generateMetadata({ params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const { isEnabled: preview } = await draftMode();
  return buildContentPageMetadata("blogPost", slug, locale, preview);
}

// Locations use a different title field:
return buildContentPageMetadata("location", slug, locale, preview, {
  titleField: "locationName",
});

// Person titles are derived from firstName + lastName inside the helper.
return buildContentPageMetadata("person", slug, locale, preview);
```

For microcopy-driven routes (e.g. sitemap), build metadata inline.

### Catch-all pages (`uniquePage` / `contentHub`)

Use `buildPageByPathMetadata` — same pattern as slug routes, path-based lookup:

```typescript
// app/[locale]/[[...slug]]/page.tsx
import { buildPageByPathMetadata } from "@/lib/contentful";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const pathSegments = slug?.length ? slug : ["home"];
  const { isEnabled: preview } = await draftMode();
  return buildPageByPathMetadata(pathSegments, locale, preview);
}
```

Both page helpers delegate to `buildMetadata()` in `lib/contentful/seo.ts` for SEO field mapping. Change rendering logic there; change fetch/orchestration in `page-helpers.ts`.

## Common Pitfalls

### Missing Default SEO

If `defaultSeo` is null, pages without entry-specific SEO will have minimal metadata. Always set up a default SEO entry in global settings.

### Forgetting to Await Params

In Next.js 15+, `params` is a Promise:

```typescript
// Wrong
export async function generateMetadata({ params }) {
  const post = await getContentBySlug("blogPost", params.slug, params.locale);
}

// Correct
export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const post = await getContentBySlug("blogPost", slug, locale);
}
```

### Title Duplication

The function adds the site name suffix automatically. Don't add it manually:

```typescript
// Wrong - results in "Title | Contentful Jumpstart | Contentful Jumpstart"
buildMetadata({
  entryTitle: "Title | Contentful Jumpstart",
  siteName: "Contentful Jumpstart",
});

// Correct
buildMetadata({
  entryTitle: "Title",
  siteName: "Contentful Jumpstart",
});
```

## Next Steps

- [Global Settings](./global-settings.md) - Where default SEO is configured
- [Queries](../contentful/queries.md) - Fetching content with SEO metadata
