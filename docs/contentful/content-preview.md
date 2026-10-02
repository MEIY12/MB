# Content Preview

This document explains how to configure Contentful live preview and draft mode in this project.

## Overview

Contentful's "Open Preview" button lets editors view draft content before publishing:

1. Contentful calls your preview URL with entry information
2. `/api/enable-draft` validates the secret, enables Next.js draft mode, and redirects to the page
3. The site fetches from the Content Preview API (CPA) and shows draft content

While draft mode is active, editors also get **live updates** (changes appear without refresh) and **inspector mode** (click-to-edit in the preview iframe). Both are powered by the Live Preview SDK and Content Source Maps — see [Inspector mode](#inspector-mode-content-source-maps).

## Environment Setup

Add the preview secret to your `.env` file:

```bash
CONTENTFUL_PREVIEW_SECRET=your-secret-here
```

This secret is shared between your app and Contentful to prevent unauthorized preview access. Use a long, random value in production.

## Configuring Preview URLs in Contentful

In Contentful, go to **Settings → Content preview** and add a preview URL for each content type you want to preview.

You only need **two URL patterns**. The `ctype` parameter must be the entry's real Contentful content type ID (e.g. `callToAction`, not a generic label).

### Understanding the URL Format

| Format                     | Meaning                                                                                | Example               |
| -------------------------- | -------------------------------------------------------------------------------------- | --------------------- |
| `{entry...}` or `{locale}` | **Contentful template variable** — keep as-is; Contentful replaces these automatically | `{entry.fields.slug}` |
| `https://example.com`      | **Your site URL** — replace with your actual domain                                    | `https://mysite.com`  |
| `YOUR-SECRET`              | **Your preview secret** — replace with your `CONTENTFUL_PREVIEW_SECRET` value          | `abc123xyz`           |

### Pattern A — Routed content (slug)

For content types with their own URL on the site, use `slug={entry.fields.slug}`:

```
https://YOUR-DOMAIN.com/api/enable-draft?ctype={entry.sys.contentType.sys.id}&slug={entry.fields.slug}&locale={locale}&secret=YOUR-SECRET&timeline={timeline}
```

**Example (blogPost):**

```
https://mysite.com/api/enable-draft?ctype={entry.sys.contentType.sys.id}&slug={entry.fields.slug}&locale={locale}&secret=my-preview-secret-123&timeline={timeline}
```

Use this same pattern for every **routed** type:

| Content type ID  | Example path                         |
| ---------------- | ------------------------------------ |
| `blogPost`       | `/blog/{slug}`                       |
| `caseStudy`      | `/case-studies/{slug}`               |
| `contentHub`     | `/{slug}` (parent chain)             |
| `event`          | `/events/{slug}`                     |
| `location`       | `/locations/{slug}`                  |
| `person`         | `/person/{slug}`                     |
| `supportArticle` | `/support/{slug}`                    |
| `uniquePage`     | `/{path}` (parent chain; home → `/`) |

Route prefixes live in [`lib/contentful/config.ts`](../../lib/contentful/config.ts) (`CONTENT_TYPES`).

### Pattern B — Embedded content (entry ID)

For entries that do not have a standalone route — they normally render inside pages — use `id={entry.sys.id}`. This also powers the **component preview** route at `/[locale]/component/[id]`, which renders a single entry in isolation so editors can preview a block (e.g. a CTA or collection) without finding the page it lives on:

```
https://YOUR-DOMAIN.com/api/enable-draft?ctype={entry.sys.contentType.sys.id}&id={entry.sys.id}&locale={locale}&secret=YOUR-SECRET&timeline={timeline}
```

**Example (callToAction):**

```
https://mysite.com/api/enable-draft?ctype={entry.sys.contentType.sys.id}&id={entry.sys.id}&locale={locale}&secret=my-preview-secret-123&timeline={timeline}
```

The route redirects to `/[locale]/component/[id]`. That page is **draft-only** (returns 404 when draft mode is off).

Use Pattern B for embedded/registry types, including:

`alert`, `basicCollection`, `callToAction`, `collection`, `curatedCollection`, `disclaimer`, `dynamicCollection`, `factoid`, `faqItem`, `flexFragment`, `mediaWrapper`, `organization`, `quote`

In Contentful, add a preview URL for each content type. Pick Pattern A or Pattern B based on whether the type is routed or embedded — the template is the same for every type in that group.

### How the route chooses slug vs id

[`app/api/enable-draft/route.ts`](../../app/api/enable-draft/route.ts) checks whether the content type has a route prefix in `CONTENT_TYPE_PREFIXES`:

- **Has prefix** (routed types above) → requires `slug`
- **No prefix** (embedded types above) → requires `id`, redirects to `/component/{id}`

## How It Works

```
┌─────────────────────────────────────────────────────────────────┐
│  Contentful Editor clicks "Open Preview"                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  GET /api/enable-draft?ctype=blogPost&slug=my-post&...          │
│                                                                 │
│  1. Validate secret matches CONTENTFUL_PREVIEW_SECRET           │
│  2. Fetch entry from Contentful (preview: true)                 │
│  3. Build redirect path based on content type                   │
│  4. Enable Next.js draft mode                                   │
│  5. Redirect to the content page                                │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  User sees draft content; live updates + inspector mode active  │
└─────────────────────────────────────────────────────────────────┘
```

### Query Parameters

| Parameter  | Required           | Description                                               |
| ---------- | ------------------ | --------------------------------------------------------- |
| `secret`   | Yes                | Must match `CONTENTFUL_PREVIEW_SECRET`                    |
| `ctype`    | Yes                | Content type ID (e.g. `blogPost`)                         |
| `slug`     | For routed types   | The entry's slug field                                    |
| `id`       | For embedded types | The entry's system ID                                     |
| `locale`   | No                 | Defaults to `en-US`                                       |
| `timeline` | No                 | Contentful Timeline preview token for a scheduled Release |

### Path Resolution

- **uniquePage / contentHub**: Parent chain → full path (e.g. `/products/featured`)
- **Other routed types**: Prefix + slug (e.g. `/blog/my-post`)
- **Embedded types**: `/component/{id}`

## Inspector Mode (Content Source Maps)

[Inspector mode](https://www.contentful.com/developers/docs/tutorials/preview/inspector-mode/) lets editors click content in the preview iframe and jump to the matching field in Contentful.

This project uses **Content Source Maps** (automatic tagging) — not manual `useContentfulInspectorMode` wiring on each field. Content Source Maps require a Contentful **Premium** plan.

### What is already configured

| Piece                       | Location                                                                                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CPA client with source maps | [`lib/contentful/client.ts`](../../lib/contentful/client.ts) — `includeContentSourceMaps: true` when `preview` is true                                                                                        |
| Live Preview provider       | [`components/preview/live-preview-provider.tsx`](../../components/preview/live-preview-provider.tsx) — `enableInspectorMode` and `enableLiveUpdates` when draft mode is on                                    |
| Live entry subscriptions    | [`components/rendering/component-resolver.tsx`](../../components/rendering/component-resolver.tsx) — `useContentfulLiveUpdates`                                                                               |
| Encoding cleanup            | [`lib/contentful/utils.ts`](../../lib/contentful/utils.ts) and [`lib/contentful/queries.ts`](../../lib/contentful/queries.ts) — `splitEncoding()` strips hidden metadata when comparing or displaying strings |

Source maps embed invisible metadata in text fields. Render field values as returned from the preview client (after live updates) so inspector links work. Use `splitEncoding` when you need the clean string — for slug matching, strict comparisons, or non-visual uses.

### Supported field types (Contentful)

Content Source Maps tag text, rich text, lists of short text, and asset title/description (when used as image `alt`). They do **not** tag URLs, ISO dates, or slug/dropdown widgets. See [Contentful's field support table](https://www.contentful.com/developers/docs/tutorials/preview/inspector-mode/#supported-field-types).

## Local Development

```
http://localhost:3000/api/enable-draft?ctype={entry.sys.contentType.sys.id}&slug={entry.fields.slug}&locale={locale}&secret=your-local-secret&timeline={timeline}
```

Configure multiple preview environments in Contentful (local, staging, production).

## Draft Mode in Pages

Pages pass the draft flag into queries:

```typescript
import { draftMode } from "next/headers";

export default async function Page({ params }) {
  const { isEnabled: preview } = await draftMode();
  const post = await getContentBySlug("blogPost", slug, locale, preview);
}
```

See [Queries](./queries.md) for how preview affects fetching.

## Draft Mode in Client Components

Server components get draft mode from `draftMode()` directly. Client components can't call that, so `LivePreviewProvider` ([`components/preview/live-preview-provider.tsx`](../../components/preview/live-preview-provider.tsx)) exposes the same flag via context:

```tsx
import { useDraftMode } from "@/components/preview";

function MyClientComponent() {
  const isDraftMode = useDraftMode();
  if (!isDraftMode) return null;
  return <div>Debug info only visible in draft mode</div>;
}
```

Used by `ComponentResolver` (only logs the "no component registered" warning in draft mode), `Debug`, `ContentHub`, and `DynamicCollection`.

## The Preview Bar

When draft mode is active, a banner appears at the top of the page ([`app/[locale]/layout.tsx`](../../app/[locale]/layout.tsx)) with an **Exit Draft Mode** button that calls `/api/disable-draft`.

## Iframe Compatibility

The enable-draft route re-sets the draft cookie with `SameSite=None` so preview works inside Contentful's iframe:

```typescript
response.cookies.set("__prerender_bypass", draftCookie.value, {
  httpOnly: true,
  sameSite: "none",
  secure: true,
  path: "/",
});
```

## Securing `/api/enable-draft`

The preview secret is the baseline protection for this route. For production deployments, consider whether additional safeguards are appropriate — for example rate limiting, IP allowlists, or edge authentication — especially if the preview URL is reachable on a public domain. This project does not implement those layers by default.

## Troubleshooting

### "Invalid token" Error

The `secret` parameter does not match `CONTENTFUL_PREVIEW_SECRET`. Check the secret in Contentful's preview URL and in your `.env` file.

### "Entry not found" Error

- `ctype` matches the actual content type ID
- `slug` or `id` is correct for the pattern (routed vs embedded)
- The entry exists (including as a draft)

### "Missing id parameter for component" / "Missing slug parameter"

Wrong pattern for the content type. Routed types need `slug`; embedded types need `id`.

### Preview Not Showing Draft Content

Pass the preview flag into queries:

```typescript
const { isEnabled: preview } = await draftMode();
const content = await getContentBySlug(type, slug, locale, preview);
```

### Inspector Mode Not Working

- Confirm Content Source Maps are available on your Contentful plan (Premium)
- Preview fetches must use `getClient(true)` (source maps enabled)
- Field values must be rendered from preview/live-updated data
- Use `splitEncoding` only when you need the cleaned string, not for display in preview

## Next Steps

- [Queries](./queries.md) — How preview mode affects data fetching
- [Components overview](../components/overview.md) — Live updates and nested entry subscriptions
- [Global Settings](../patterns/global-settings.md) — Preview mode context
