# AI Agent Instructions

This is **project-kernel** — a seed codebase for Contentful + Next.js + TypeScript demos. Solutions Engineers fork it to build custom demos for prospects, prompting AI agents (you) to add or reshape features on top of the established core. It is intentionally verbose and heavily commented so that both humans and AI tools can understand the "why" behind every decision before touching it. When in doubt, lean toward clarity over brevity.

## What this project is

A demo-seeding codebase, not a finished product. The core features — Contentful integration, component rendering, routing, preview — are established and should be extended, not rebuilt. Every pattern is documented in `docs/`. Every file has a JSDoc header. Every non-obvious decision has a comment. This is by design — comments and docs are what let an AI agent safely customize this codebase for a new demo without re-deriving the architecture from scratch. Do not "clean up" comments or documentation.

---

## Architecture

### Route structure

```
app/
├── layout.tsx                    # Root HTML shell; <html lang> from x-locale header
├── [locale]/
│   ├── layout.tsx                # force-dynamic; settings + preview providers
│   ├── (site)/                   # Route group — URLs unchanged; adds nav/footer
│   │   ├── layout.tsx            # Nav, announcements, footer
│   │   ├── [[...slug]]/page.tsx  # Catch-all (uniquePage, contentHub)
│   │   ├── blog/[slug]/page.tsx
│   │   ├── case-studies/[slug]/page.tsx
│   │   ├── events/[slug]/page.tsx
│   │   ├── locations/[slug]/page.tsx
│   │   ├── person/[slug]/page.tsx
│   │   ├── support/[slug]/page.tsx
│   │   └── sitemap/page.tsx
│   ├── mobile/                   # Phone-frame preview of the same pages (see docs/patterns/mobile-preview.md)
│   │   ├── layout.tsx            # PhoneFrame + RenderModeProvider("mobile") + tab bar
│   │   └── …/page.tsx            # One-line re-exports of the (site) pages
│   └── component/                # Outside (site) — no nav/footer
│       ├── layout.tsx            # Minimal preview shell
│       └── [id]/page.tsx         # Draft-only isolated component preview
├── api/
│   ├── enable-draft/route.ts     # Contentful preview entry point
│   ├── disable-draft/route.ts    # Exit preview
│   └── locales/route.ts          # Locale list for middleware
└── sitemap.ts, robots.ts         # SEO routes
```

### Fetch model

- **`export const dynamic = "force-dynamic"`** on `app/[locale]/layout.tsx` — all locale routes fetch fresh Contentful data on every request
- **React `cache()`** on query functions dedupes within a single page load (layout + page + metadata share results)
- **No `generateStaticParams`** — slugs resolve at request time
- See `docs/contentful/caching.md` for rationale and optional production upgrade paths

### Locale routing

`proxy.ts` (Next.js middleware) redirects paths without a locale prefix to `/{DEFAULT_LOCALE}/...`. It runs in Edge Runtime so it cannot use the Contentful SDK — it fetches locales from `GET /api/locales`, validates the response shape, sets an `x-locale` request header for `app/layout.tsx` to set `<html lang>`, and falls back to `DEFAULT_LOCALE` on failure.

---

## Contentful patterns

### Always import from the public barrel

```typescript
import { ContentSlugPage, getContentBySlug, isContentfulEntry } from "@/lib/contentful";
```

**Never** import from internal paths (`@/lib/contentful/queries`, `@/lib/contentful/utils`, etc.) in `app/` or `components/`. ESLint enforces this. The one exception: client components that only need types may import from `@/lib/contentful/types` because the full barrel includes server-only helpers.

### Type locations

| Types                                                     | Location                                                                    |
| --------------------------------------------------------- | --------------------------------------------------------------------------- |
| `ContentfulEntry`, `IconData`, `isContentfulEntry`        | `lib/contentful/types.ts` (hand-written)                                    |
| Per-content-type skeletons (`TypeBlogPostSkeleton`, etc.) | `types/contentful/` (generated — run `bun run generate:types`)              |
| Rendering helpers (`TypedEntry`, `WithClassName`)         | `components/rendering/types.ts` (re-exports from `lib/contentful/types.ts`) |

### Choose the existing content type

Model each thing with the content type that is built for it — `caseStudy` for customer stories, `blogPost` for articles/reports, `organization` for company logos, `quote` for testimonials, `factoid` for stats — even if some required fields end up as placeholders. `callToAction` is for promos with a button, not a catch-all, and don't add fields to it to imitate another type. Mapping table, required fields, and the stub convention: [`docs/contentful/choosing-content-types.md`](./docs/contentful/choosing-content-types.md).

### Collections group things

A `collection` groups two or more entries (the group may have a `heading` / `introduction`). Never use one with zero or one item as a section wrapper: a heading + body block is a `flexFragment`, media carries its own title on its type, and a lone entry goes straight in the page `content`. Rules: [`docs/contentful/choosing-content-types.md`](./docs/contentful/choosing-content-types.md#when-a-collection-is-right).

### Slug route pattern

Use `ContentSlugPage` — do not duplicate fetch + disclaimers + `ComponentResolver` in each route:

```typescript
import { ContentSlugPage, buildContentPageMetadata, resolveRelatedContentFromEntryOrRecent } from "@/lib/contentful";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const { isEnabled } = await draftMode();
  return buildContentPageMetadata("blogPost", slug, locale, isEnabled);
}

export default async function BlogPostRoute({ params }) {
  const { locale, slug } = await params;
  const { isEnabled: isPreview } = await draftMode();
  return (
    <ContentSlugPage
      contentType="blogPost"
      slug={slug}
      locale={locale}
      preview={isPreview}
      resolveExtraProps={(ctx) =>
        resolveRelatedContentFromEntryOrRecent(ctx, "blogPost", "-fields.publishDate")
      }
    />
  );
}
```

Use `prefetchExtraProps` when extra data can load in parallel with the slug fetch. Use `resolveExtraProps` when extra data depends on the loaded entry (geocoding, related content from entry fields).

### Catch-all route pattern

```typescript
import { buildPageByPathMetadata, getPageByPath } from "@/lib/contentful";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const pathSegments = slug?.length ? slug : ["home"];
  const { isEnabled } = await draftMode();
  return buildPageByPathMetadata(pathSegments, locale, isEnabled);
}
```

**Note:** `app/[locale]/(site)/[[...slug]]/page.tsx` itself is the one sanctioned exception to the "use `ContentSlugPage`" rule below — it serves two content types (`uniquePage`, `contentHub`) and handles `contentHub`'s dynamic-collection hydration, which `ContentSlugPage` doesn't support. Don't "fix" it into using `ContentSlugPage`.

### URL building

Never manually construct URLs. Use utilities:

```typescript
import { buildUrlFromEntry, resolveEntryUrl } from "@/lib/contentful";

const url = buildUrlFromEntry(entry); // any entry with slug
const href = resolveEntryUrl(entry); // Link or NavigationItem entries
```

### Entry type guards

```typescript
import { filterValidEntries, isContentfulEntry } from "@/lib/contentful";

if (isContentfulEntry(entry)) {
  /* safe to access entry.fields */
}
const validItems = filterValidEntries(items); // strips unresolved links
```

### Config constants

- `DEFAULT_SETTINGS_NAME` — the `siteName` of the globalSettings entry (`getSettingsByName` matches `fields.siteName`, not `internalName`)
- `CONTENT_TYPES` / `CONTENT_TYPE_PREFIXES` — route prefixes and labels (single source of truth)
- `DYNAMIC_CONTENT_TYPE_MAP` — maps contentHub dropdown values to content type IDs

### Query error behavior

- **Published mode:** API or env errors throw (500). Empty results return `null` / `[]`.
- **Preview mode:** Logs `[Contentful Preview]` and returns safe fallbacks.
- **`getLocales()`:** Always falls back to `DEFAULT_LOCALE` on error.

---

## Component patterns

### Folder structure

```
components/blog-post/
├── blog-post.tsx                 # Full page (layoutType="page" → header band + body)
├── blog-post-generic-card.tsx     # Uniform card tile (layoutType="generic")
├── blog-post-card.tsx            # Type-specific card, no description (layoutType="card")
├── blog-post-hero.tsx            # Embedded promo band (layoutType="hero")
├── blog-post-editorial-card.tsx  # 50/50 promo card (layoutType="editorial")
└── index.ts                      # Barrel exports
```

CTA `hero` is a full-width accent-themed promo band; CTA `editorial` is a 50/50 promo card, same as other content types.

### Naming conventions

| Variant         | File suffix                 | layoutType  | Composition                         |
| --------------- | --------------------------- | ----------- | ----------------------------------- |
| Full page       | `{name}.tsx`                | `page`      | Header band + body                  |
| Uniform tile    | `{name}-generic-card.tsx`   | `generic`   | `CardLink` + `CardThumbnail`        |
| Typed card      | `{name}-card.tsx`           | `card`      | `Card` + `CardFooter`               |
| Hero slot       | `{name}-hero.tsx`           | `hero`      | Two-column promo band               |
| Editorial promo | `{name}-editorial-card.tsx` | `editorial` | `Card` responsive grid + CTA button |
| Compact         | `{name}-compact.tsx`        | `compact`   | specialty                           |
| Avatar          | `{name}-avatar.tsx`         | `avatar`    | specialty                           |

**Page ladder:** `page` / `generic` / `card` / `hero` / `editorial`. `page` = own-page chrome (header band + body). `hero` = embedded CMS hero field or Stack (two-column promo band). `editorial` = 50/50 promo card (carousels always use this).

**Specialty:** `compact`, `avatar`, `accordion`, `panel`, `embedded-block`, `inline-block` — composition/collection helpers, not the ladder. See `SpecialtyLayoutType` in `component-registry-types.ts`.

### Props pattern

```typescript
import { TypedEntry, WithClassName } from "@/components/rendering";
import type { TypeBlogPostSkeleton } from "@/types/contentful";

type BlogPostGenericCardProps = WithClassName<TypedEntry<TypeBlogPostSkeleton>>;

export function BlogPostGenericCard({ fields, className }: BlogPostGenericCardProps) {
  const { title, slug, media } = fields;
  // ...
}
```

`TypedEntry<T>` is `Entry<T, undefined, string>` — `sys` is always present, no optional chaining needed.

### Registry registration

1. Add content type ID to `components/rendering/content-type-ids.ts`
2. Create `components/rendering/configs/{content-type}.ts`
3. Register in `components/rendering/configs/index.ts`

```typescript
import {
  BlogPost,
  BlogPostCard,
  BlogPostEditorialCard,
  BlogPostGenericCard,
  BlogPostHero,
} from "@/components/blog-post";
import type { TypeBlogPostSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const blogPostConfig: ContentTypeRenderConfig<TypeBlogPostSkeleton> = {
  typename: "blogPost",
  layouts: {
    generic: BlogPostGenericCard, // uniform card tile
    card: BlogPostCard, // type-specific card, no description
    page: BlogPost, // header band + body
    hero: BlogPostHero, // two-column promo band
    editorial: BlogPostEditorialCard, // 50/50 promo card
  },
};

export default blogPostConfig;
```

### Collection layouts

`ComponentResolver` (above) renders one entry. A second, separate registry — `LayoutResolver` / `components/rendering/layout-registry.ts` — renders a _collection_ of entries (collection, contentHub, etc.) as a grid, carousel, accordion, or tabs.

- `CollectionLayoutType` (`"Default" | "Grid" | "Carousel" | "Accordion" | "Tabs"`) is a **different type** from the per-entry `LayoutType` (`page`/`generic`/`card`/`hero`/`editorial`/specialty) used above — don't conflate them.
- The `CollectionLayoutType` string keys in `layoutRegistry` must match the Contentful dropdown field's option values **exactly**. There's no compile-time link between the CMS field and this registry — a mismatched or renamed dropdown option fails silently (falls through to the default case in `resolveItemLayoutType`) rather than a build error.
- The `collection` content type has its own CMS `layout` values (`Carousel (Full)`, `Carousel (Multi)`, `Alternating Stack`, …) that `components/collection/collection.tsx` maps onto these registry keys — see `docs/components/layouts.md`.
- `resolveItemLayoutType(layout, itemCount, { isCurated })` maps a collection layout to the per-entry `LayoutType` its items should render with (e.g. `Carousel` → `editorial`, `Accordion` → `accordion`). See the resolution table in `layout-registry.ts`'s JSDoc for the full mapping.

### Mobile variants

The `/[locale]/mobile/*` route renders the same pages in a phone frame. Content links must use `Link` from `@/components/ui/link` (not `next/link`) so they stay inside `/mobile`. To restyle for mobile, prefer the `mobile:` Tailwind variant, then a `mobile` map in the content type's config with a `*.mobile.tsx` component. Details: `docs/patterns/mobile-preview.md`.

### Inspector mode tagging (temporary)

Content Source Maps are **off** (they break personalization), so click-to-edit in Contentful's preview requires manual tagging. **Every component that renders a text, rich text, or media field must tag it** until source maps are supported again:

```typescript
import { usePreviewProps } from "@/components/preview";

// REMOVE WHEN SOURCE MAPS RETURN: manual inspector-mode tags (see usePreviewProps)
const { getProps } = usePreviewProps({ sys });
<h2 {...getProps("title")}>{title}</h2>;
```

`fieldId` is the exact Contentful field ID. The hook returns `{}` outside draft mode and passes `space`/`environment` from `entry.sys` so cross-space entries route correctly. Always keep the `REMOVE WHEN SOURCE MAPS RETURN` comment — it is how this gets removed later. Details and removal steps: `docs/contentful/content-preview.md`.

### Styling

Styling uses Tailwind CSS with design tokens defined in `app/globals.css` (OKLCH color scale, registered with Tailwind via `app/styles/theme-bridge.css`). Combine classes with `cn()` from `lib/utils.ts`, which merges `clsx` + `tailwind-merge` so a `className` prop can override a component's own base classes.

```typescript
import { cn } from "@/lib/utils";

<div className={cn("rounded-lg border p-4", className)} />
```

---

## Anti-patterns

These are the mistakes AI tools and new contributors make most often in this codebase. Each one has a reason — understand the why before overriding.

### ❌ Do not add `generateStaticParams` to slug routes

```typescript
// WRONG
export async function generateStaticParams() {
  const entries = await getSitemapEntriesForContentType("blogPost");
  return entries.map(({ slug }) => ({ slug }));
}
```

**Why:** This project deliberately uses `force-dynamic` and request-time fetching so content is always fresh without a rebuild or revalidation step. Static params lock slugs at build time — any new or renamed Contentful entry would 404 until the next deploy. The always-fresh model is a deliberate default for this seed project; see `docs/contentful/caching.md` for when and how to add caching if a specific demo needs it.

---

### ❌ Do not import from internal `@/lib/contentful/*` paths

```typescript
// WRONG — bypasses the public API contract
import { getContentBySlug } from "@/lib/contentful/queries";
import { isContentfulEntry } from "@/lib/contentful/utils";
```

```typescript
// CORRECT
import { getContentBySlug, isContentfulEntry } from "@/lib/contentful";
```

**Why:** The barrel (`lib/contentful/index.ts`) is the public API. Internal modules are implementation details that can be reorganised without breaking callers. ESLint enforces this in `app/` and `components/` — you will get a lint error if you bypass it.

---

### ❌ Do not duplicate the slug route pattern inline

```typescript
// WRONG — reinventing what ContentSlugPage already does
export default async function BlogPostRoute({ params }) {
  const data = await getContentBySlug("blogPost", slug, locale, isPreview);
  if (!data) return notFound();
  const disclaimers = findEntriesByContentType(data, "disclaimer");
  return (
    <DisclaimersProvider disclaimers={disclaimers}>
      <ComponentResolver data={data} layoutType="page" />
      <Disclaimers />
    </DisclaimersProvider>
  );
}
```

```typescript
// CORRECT
return <ContentSlugPage contentType="blogPost" slug={slug} locale={locale} preview={isPreview} />;
```

**Why:** `ContentSlugPage` in `lib/contentful/slug-page.tsx` encapsulates the full pattern — fetch, notFound, disclaimers, ComponentResolver — with numbered step comments in one place. Duplicating it across routes means the next person adding a route misses steps (usually disclaimers) and the pattern diverges silently.

---

### ❌ Do not construct URLs by string concatenation

```typescript
// WRONG
const url = `/blog/${entry.fields.slug}`;
const url = `/${locale}${CONTENT_TYPE_PREFIXES.blogPost}/${slug}`;
```

```typescript
// CORRECT
import { buildUrlFromEntry, resolveEntryUrl } from "@/lib/contentful";

const url = buildUrlFromEntry(entry);
```

**Why:** URL construction involves content type prefix lookup, parent chain traversal for `uniquePage`/`contentHub`, and edge cases for the home path. Hand-rolling it produces subtly wrong URLs for nested pages and breaks when prefixes change in `lib/contentful/config.ts`.

---

### ❌ Do not add a component without inspector-mode tags

**Why:** With Content Source Maps off, an untagged field is not click-to-edit in the Contentful preview. New components must use `usePreviewProps` (see "Inspector mode tagging" above) until source maps return.

---

### ❌ Do not render Contentful entries outside `ComponentResolver`

```typescript
// WRONG — hardcoding layout bypasses the registry
import { BlogPost } from "@/components/blog-post";
return <BlogPost fields={entry.fields} />;
```

```typescript
// CORRECT
import { ComponentResolver } from "@/components/rendering";
return <ComponentResolver data={entry} layoutType="page" />;
```

**Why:** `ComponentResolver` looks up the correct component from the content type registry, handles unresolved links gracefully, and injects draft mode context for live preview. Rendering components directly breaks live preview and bypasses the fallback handling.

---

## How a request flows through this project

Tracing a single URL end-to-end is the fastest way to understand how the pieces connect. Here is what happens when a browser requests `/en-US/blog/my-post`:

```
Browser → /en-US/blog/my-post
│
├── proxy.ts (Edge Middleware)
│   ├── Detects locale prefix "en-US" via getLocaleFromPathname()
│   ├── Sets x-locale: en-US header
│   └── Forwards request (no redirect needed)
│
├── app/layout.tsx (Root Layout)
│   ├── Reads x-locale header → sets <html lang="en-US">
│   └── Renders fonts + global styles
│
├── app/[locale]/layout.tsx (Locale Layout)
│   ├── force-dynamic — fetches fresh on every request
│   ├── getSettingsByName() / getMicrocopy() → providers
│   └── Renders GlobalSettingsProvider, children
│       └── (site)/layout.tsx adds NavBar + Footer (skipped for /component/*)
│
├── app/[locale]/blog/[slug]/page.tsx
│   ├── generateMetadata() → buildContentPageMetadata("blogPost", "my-post", "en-US", false)
│   │   └── getContentBySlug() + getSettingsByName() in parallel → Next.js Metadata
│   │
│   └── BlogPostRoute() → <ContentSlugPage contentType="blogPost" slug="my-post" .../>
│
├── lib/contentful/slug-page.tsx (ContentSlugPage)
│   ├── 1. getContentBySlug("blogPost", "my-post", "en-US", false)
│   │      └── Contentful Delivery API → resolved entry graph (include: 3)
│   ├── 2. notFound() if no entry
│   ├── 3. resolveExtraProps() → related blog posts
│   ├── 4. findEntriesByContentType(data, "disclaimer") → disclaimer entries
│   └── 5. <DisclaimersProvider> → <ComponentResolver data={entry} layoutType="page" />
│
└── components/rendering/component-resolver.tsx (ComponentResolver)
    ├── Reads contentType from entry.sys.contentType.sys.id → "blogPost"
    ├── Looks up configs["blogPost"].layouts["page"] → BlogPost
    └── Renders <BlogPost fields={...} sys={...} />
```

**Key insight:** `getSettingsByName()` is called in both the layout and `generateMetadata()`. React `cache()` on the query function means the second call returns the already-fetched result — zero extra API calls within a single page load.

---

## Code style and commenting

This codebase is intentionally verbose. Comments exist to teach. Every file has a JSDoc header, large files have a Table of Contents, and route handlers use numbered step comments.

See [`docs/contributing.md`](./docs/contributing.md) for the full conventions with examples.

The short version: file header → section dividers → JSDoc on exports → numbered steps in routes.

---

## Contributing changes upstream

Forks of this repo may send generic improvements back via PR. When asked to prepare one, follow [`docs/contributing-upstream.md`](./docs/contributing-upstream.md). The two rules agents most often break:

- **Never edit `setup/content-setup.json`** in a PR. Content model changes go in a migration script in `setup/migrations/`; the maintainer re-exports the JSON.
- **Strip prospect-specific content** (names, branding, copy, env values) and commit regenerated types only for the content types that changed.

---

## Key files reference

| File                             | Purpose                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| `lib/contentful/index.ts`        | Public barrel — the only import path for `app/` and `components/`                    |
| `lib/contentful/queries.ts`      | 25+ query functions with React `cache()`                                             |
| `lib/contentful/utils.ts`        | 20+ utilities (URL building, type guards, data extraction)                           |
| `lib/contentful/types.ts`        | Hand-written entry types shared by data layer and rendering                          |
| `lib/contentful/slug-page.tsx`   | `ContentSlugPage` — shared render helper for slug routes                             |
| `lib/contentful/page-helpers.ts` | `buildContentPageMetadata` / `buildPageByPathMetadata`                               |
| `lib/contentful/config.ts`       | `CONTENT_TYPES`, `DEFAULT_SETTINGS_NAME`, etc.                                       |
| `lib/contentful/seo.ts`          | `buildMetadata()` — maps Contentful SEO entry to Next.js Metadata                    |
| `components/rendering/`          | `ComponentResolver`, `LayoutResolver`, config registry                               |
| `proxy.ts`                       | Locale detection middleware (Edge Runtime); sets `x-locale` header for `<html lang>` |
| `app/api/enable-draft/route.ts`  | Contentful preview entry point                                                       |
| `AGENTS.md`                      | This file — canonical AI instructions, tool-agnostic                                 |

---

## Docs

Full documentation lives in `docs/`. Start with `docs/README.md` for a recommended reading order.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
