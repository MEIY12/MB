# Caching Strategy

How this project fetches Contentful data, and caching patterns to consider as you extend the project.

---

## What this project does

| Layer       | Approach                                                                                                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Routes**  | `export const dynamic = "force-dynamic"` on [`app/[locale]/layout.tsx`](../../app/[locale]/layout.tsx) — fresh data every request                                |
| **Fetch**   | Contentful SDK with resolved links (`.withoutUnresolvableLinks` in [`getClient()`](../../lib/contentful/client.ts))                                              |
| **Dedup**   | React `cache()` on query functions in [`lib/contentful/queries.ts`](../../lib/contentful/queries.ts) — within a single page load only (layout + page + metadata) |
| **Preview** | `draftMode()` + Preview API; same request-time model as published traffic                                                                                        |
| **Paths**   | No `generateStaticParams` — slugs resolve at request time                                                                                                        |

Components expect **resolved entries** (linked content inlined in `fields`). Preview and published traffic share the same fetch model.

For dedup details, see [Queries](./queries.md).

---

## Why this project stays always fresh

This project **intentionally omits caching between page loads** in Next.js — no ISR, no webhook revalidation route, no stored results reused when a later visitor loads a page. React `cache()` still dedupes duplicate fetches **within** a single page load (layout + page + metadata); it does not reuse data across separate visits. That is a deliberate default for the seed project, not a statement that caching is unnecessary.

### Ease of understanding

The default uses one straightforward fetch model: `force-dynamic` routes, resolved SDK links, and React `cache()` to dedupe duplicate calls within a single page load. You can follow a single path from Contentful → query → component without also learning invalidation rules, tag design, or preview bypass logic on day one.

That simplicity has tradeoffs. Your app requests content from Contentful on every page load. Published content is served through Contentful's Delivery API CDN, so responses are fast — but your Next.js server still fetches each time rather than serving from its own cache. Preview and published traffic share the same model, which keeps draft mode easy to reason about.

### Caching is important — choose based on your use case

In production, caching is often essential for TTL, API cost, and scale. The right approach depends on your product, not a default. Common directions to evaluate:

| Your priority                       | Mechanisms to consider                                                           |
| ----------------------------------- | -------------------------------------------------------------------------------- |
| Fresh content soon after publish    | Contentful webhooks + on-demand revalidation (`revalidateTag`, `revalidatePath`) |
| Granular invalidation               | Cache tags per entry ID or content type                                          |
| Mostly static marketing pages       | ISR, static generation, or time-based revalidation                               |
| High traffic, mixed freshness needs | Layered caching — cached queries or shells with dynamic pockets                  |
| Editorial preview                   | Bypass or branch cache when `draftMode()` is on                                  |

There is no single best strategy — and you can mix approaches in the same project. A blog might use webhook-driven revalidation for fast publish turnaround, while product pages use Cache Components at the data boundary, and event listings stay fully dynamic. Weigh traffic, editorial workflow, acceptable staleness, and how much complexity your team wants to maintain before adopting one.

---

## Patterns to consider as you build

When you add caching, match the mechanism to your freshness and complexity requirements.

### Stay dynamic (current default)

- Simplest mental model; preview stays straightforward
- Your app requests content from Contentful on every page load (Delivery API responses are CDN-backed on Contentful's side)
- Locale lists and content are fetched at request time — no Next.js cache layer to invalidate when the space changes

### On-demand revalidation (webhooks + tags)

A common production path for CMS-driven sites:

- Cache query results between page loads (Cache Components at the **data** boundary, or native `fetch` with `next: { tags }`)
- Tag caches by entry ID and/or content type (`blogPost`, `uniquePage`, etc.)
- Invalidate on Contentful publish/unpublish via webhook → `revalidateTag` / `revalidatePath`
- Bypass cache when `draftMode()` is on so preview stays uncached

This gives publish-driven freshness without rebuilding the entire site on every edit.

### ISR and time-based revalidation

For pages that change infrequently, [ISR](https://nextjs.org/docs/app/building-your-application/data-fetching/incremental-static-regeneration) or static generation with a `revalidate` interval can reduce API load. Works well for marketing pages; less ideal when every publish must appear immediately unless paired with on-demand revalidation.

### Cache Components

Next.js [Cache Components](https://nextjs.org/docs/app/building-your-application/rendering/server-components#cache-components) (`"use cache"`) cache server components and async data for reuse across page loads.

- Enable in [`next.config.ts`](../../next.config.ts) with `cacheComponents: true` when you adopt this path
- Cache at the **data** boundary with JSON-serializable values
- Bypass or branch on `draftMode()` so preview still sees unpublished content

Resolved Contentful entry graphs can include circular references on complex pages. Test deeply linked content if you cache resolved SDK responses or pass full entries into cached boundaries.

### Native `fetch()` + Next.js Data Cache

The Contentful SDK uses **Axios**, so SDK calls do not automatically use Next.js `fetch` caching or `next: { tags }`.

If you want HTTP-level caching against the [Content Delivery API](https://www.contentful.com/developers/docs/references/content-delivery-api/), call Contentful with native `fetch()` and `next: { revalidate, tags }`. You trade SDK helpers (link resolution, type ergonomics) for direct control over the cache layer.

Pair with Contentful webhooks and `revalidateTag` / `revalidatePath` when you need publish-driven invalidation.

---

## Notes when adding cache

- **Preview** should bypass cache when `draftMode()` is on, or use a separate uncached fetch path for draft content.
- **Link resolution** — resolved SDK graphs are convenient for components; includes-based fetching or slimmer cached payloads may suit your caching strategy depending on page complexity.
- **Start simple** — this project gives you a working baseline; add caching when you can articulate the freshness and invalidation requirements for your use case.

---

## Related docs

- [Queries](./queries.md) — fetch patterns and React `cache()` dedup
- [Overview](./overview.md) — client setup and data flow
