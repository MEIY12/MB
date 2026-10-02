# Contentful Integration Overview

This document explains how project-kernel connects to Contentful and fetches content.

## What is Contentful?

[Contentful](https://www.contentful.com/) is a headless CMS (Content Management System). Unlike traditional CMS platforms like WordPress, Contentful doesn't include a frontend. Instead, it provides an API that your application calls to fetch content. This separation gives you complete control over how content is displayed.

## How We Connect to Contentful

The connection to Contentful is configured in `lib/contentful/client.ts`.

### The Client Factory

```typescript
// lib/contentful/client.ts
export function getClient(
  preview: boolean = false
): ContentfulClientApi<"WITHOUT_UNRESOLVABLE_LINKS"> {
  assertContentfulEnv(preview);

  const clientConfig: CreateClientParams = {
    space: getSpaceId(),
    accessToken: getDeliveryToken(),
    environment: getEnvironment(),
    host: "cdn.contentful.com",
    includeContentSourceMaps: false,
  };

  if (preview) {
    clientConfig.accessToken = getPreviewToken();
    clientConfig.host = "preview.contentful.com";
    clientConfig.includeContentSourceMaps = false; // off: breaks personalization
  }

  return createClient(clientConfig).withoutUnresolvableLinks;
}
```

Clients resolve linked entries via `.withoutUnresolvableLinks` and validate env vars before each request. See `lib/contentful/env.ts` and [`.env.example`](../../.env.example).

### Key Concepts

**Space**: A Contentful space is like a project container. It holds all your content types, entries, and assets. Each space has a unique ID.

**Environment**: Environments are like branches in git. The `master` environment is your production content. You can create additional environments for testing changes.

**Delivery API vs Preview API**:

- **Delivery API** (`cdn.contentful.com`): Returns only published content. Fast and cached.
- **Preview API** (`preview.contentful.com`): Returns draft content. Used when editors want to preview unpublished changes.

### Environment Variables

Copy [`.env.example`](../../.env.example) to `.env`. Required variables:

| Variable                          | Description                          |
| --------------------------------- | ------------------------------------ |
| `CONTENTFUL_SPACE_ID`             | Your Contentful space identifier     |
| `CONTENTFUL_ENVIRONMENT_ID`       | Environment ID (usually `master`)    |
| `CONTENTFUL_DELIVERY_API_TOKEN`   | Token for fetching published content |
| `CONTENTFUL_PREVIEW_API_TOKEN`    | Token for fetching draft content     |
| `CONTENTFUL_MANAGEMENT_API_TOKEN` | CMA token (setup + type generation)  |
| `CONTENTFUL_PREVIEW_SECRET`       | Secret for draft mode enable route   |

## Configuration-Driven Development

Content type configuration lives in `lib/contentful/config.ts`. This is the single source of truth for:

- URL prefixes (where content lives in your site)
- Labels (human-readable names for UI)
- Field options (matches how the content type is represented in fields across other content types)

```typescript
// lib/contentful/config.ts
export const CONTENT_TYPES: Record<string, ContentTypeConfig> = {
  blogPost: {
    prefix: "/blog", // URLs look like /blog/my-post
    label: "Blog", // Shown in filters, sitemaps
    fieldOption: "📄 Blog Post", // Contentful dropdown value
  },
  caseStudy: {
    prefix: "/case-studies",
    label: "Case Studies",
    fieldOption: "Case Study",
  },
  // ... more content types
};
```

### Why This Matters

When you add a new content type that requires routing, you update this configuration once and the entire application knows:

- Where to route URLs
- How to label content in the UI
- How to filter content in listings

## Fetch Model and Caching

This project fetches **fresh Contentful data on every page load**. The locale layout sets `export const dynamic = "force-dynamic"`, so routes do not cache HTML or data between requests.

Within a single page load, query functions in `queries.ts` use React `cache()` to dedupe duplicate fetches — for example when the layout, page, and `generateMetadata` all need the same settings entry.

| Layer       | Behavior                                                                |
| ----------- | ----------------------------------------------------------------------- |
| **Routes**  | `force-dynamic` on `app/[locale]/layout.tsx` — fresh data every request |
| **Client**  | SDK with resolved links (`.withoutUnresolvableLinks`)                   |
| **Dedup**   | React `cache()` on query functions — same page load only                |
| **Preview** | `draftMode()` switches to the Preview API; same request-time model      |
| **Paths**   | No `generateStaticParams` — slugs resolve at request time               |

For rationale, upgrade paths, and patterns to consider as you scale, see [Caching](./caching.md) and [Queries](./queries.md).

## Draft Mode and Preview

Editors preview unpublished content through Contentful's **Open Preview** button, which hits `/api/enable-draft`. That route validates `CONTENTFUL_PREVIEW_SECRET`, enables Next.js draft mode, and redirects to the target page.

While draft mode is active:

- Queries pass `preview: true` to `getClient()`, which uses the Preview API
- API failures log `[Contentful Preview]` and return safe fallbacks instead of throwing
- Live updates and inspector mode are handled by the Live Preview SDK (inspector mode via manual field tagging, see [Content Preview](./content-preview.md#inspector-mode-manual-tagging))

See [Content Preview](./content-preview.md) for URL patterns and Contentful space configuration.

## The Data Flow

Here's how content flows from Contentful to your browser:

```
Contentful CMS
     │
     │ API Request (CDA or CPA when draft mode is on)
     ▼
┌─────────────────────┐
│  lib/contentful/    │
│  queries.ts         │  ← React cache() dedupes within this page load
└─────────────────────┘
     │
     │ Typed Data
     ▼
┌─────────────────────┐
│  Page Component     │
│  (app/[locale]/...) │  ← Server component receives data
└─────────────────────┘
     │
     │ Props
     ▼
┌─────────────────────┐
│  ComponentResolver  │  ← Picks the right component
│  (or LayoutResolver │     for individual entries
│   for collections)  │     (or collections)
└─────────────────────┘
     │
     │ Renders
     ▼
┌─────────────────────┐
│  Content Component  │  ← BlogPost, CaseStudy, etc.
└─────────────────────┘
```

## Public API (`@/lib/contentful`)

Import from the barrel in routes and components — not from internal paths like `@/lib/contentful/queries`:

```typescript
import {
  ContentSlugPage,
  type ContentfulEntry,
  getContentBySlug,
  getMicrocopy,
  isContentfulEntry,
} from "@/lib/contentful";
```

Type-only imports from `@/lib/contentful/types` are allowed in client components that cannot import the full barrel (which includes server-only helpers).

Hand-written entry types live in `lib/contentful/types.ts`. Generated per-content-type skeletons live in `types/contentful/` (`bun run generate:types`).

## Common Pitfalls

### Forgetting to Check for Unresolved Links

Sometimes Contentful returns a link to an entry that has been unpublished or deleted. Always check if an entry is resolved before accessing its fields:

```typescript
// Bad - may crash
const title = entry.fields.linkedEntry.fields.title;

// Good - check first
if (isContentfulEntry(entry.fields.linkedEntry)) {
  const title = entry.fields.linkedEntry.fields.title;
}
```

### Not Using Preview Mode for Draft Content

If you're building preview functionality, remember to pass `preview: true` to `getClient()`. Otherwise, you'll only see published content.

```typescript
// For published content
const client = getClient();

// For draft content (preview mode)
const client = getClient(true);
```

## Next Steps

- [Caching](./caching.md) — Default fetch model and scaling options
- [Content Types](./content-types.md) — Learn about generated TypeScript types
- [Queries](./queries.md) — Understand data fetching patterns
- [Content Preview](./content-preview.md) — Configure preview URLs in Contentful
- [Component Overview](../components/overview.md) — How components render content
- [Layout System](../components/layouts.md) — How collections are arranged
