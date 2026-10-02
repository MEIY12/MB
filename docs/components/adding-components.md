# Adding New Components

This guide walks you through the full loop — from creating a content type in Contentful to a rendered, registered component in the app.

For card variant naming (`*-generic-card`, `*-card`, `*-editorial-card`), see [Card Patterns](./card-patterns.md).

## Full loop overview

Every new content type touches these layers in order:

```
1. Contentful space    → Create the content type and publish it
2. lib/contentful/     → Register in config.ts (CONTENT_TYPES)
3. types/contentful/   → Generate TypeScript types (bun run generate:types)
4. components/         → Build the component variants
5. rendering/configs/  → Register the component in the render registry
6. app/[locale]/       → Add a route (only for slug-routed content types)
```

Missing any step produces a specific failure: missing config breaks URL building, missing types cause TS errors, missing registry registration renders a debug fallback, missing route returns 404.

---

## Phase 1: Contentful setup

### Step 1: Create the content type in Contentful

In your Contentful space, create the content type with the fields you need. Make note of the **Content Type ID** (e.g. `testimonial`) — this is the machine-readable ID set at creation, not the display name.

Required fields for most content types:

- `slug` (Short text) — used for routing and URL building
- `internalName` (Short text) — used as a CMS-only label, never shown to users
- `seoMetadata` (Reference → Seo) — for SEO and sitemap control

Publish the content type before moving on — the type generator only sees published content models.

### Step 2: Register in `lib/contentful/config.ts`

Add the new content type to `CONTENT_TYPES`. This is the single source of truth for route prefixes, labels, and sitemap config:

```typescript
// lib/contentful/config.ts
export const CONTENT_TYPES: Record<string, ContentTypeConfig> = {
  // ... existing types ...
  testimonial: {
    prefix: "/testimonials", // URL prefix: /testimonials/[slug]
    label: "Testimonials", // Human-readable label for UI
    fieldOption: "💬 Testimonial", // Only needed if this type appears in contentHub dropdowns
  },
};
```

Without this, `buildUrlFromEntry()` won't know the URL prefix and the sitemap won't include entries of this type.

### Step 3: Generate TypeScript types

```bash
bun run generate:types
```

This reads your Contentful content model and regenerates `types/contentful/`. You should see a new `TypeTestimonial.ts` file appear. Commit the generated types — they are source of truth for the shape of your content.

---

## Phase 2: Component

### Step 4: Create the component folder

Create a new folder under `components/`:

```
components/
  testimonial/
    testimonial.tsx                 # Full page view (layoutType="page")
    testimonial-generic-card.tsx     # Uniform card tile (layoutType="generic")
    testimonial-card.tsx            # Type-specific card, no description (layoutType="card")
    testimonial-hero.tsx            # Embedded promo band (layoutType="hero")
    testimonial-editorial-card.tsx  # 50/50 promo card (layoutType="editorial")
    index.ts                        # Barrel export
```

## Step-by-Step Guide

Let's create a component for a hypothetical "Testimonial" content type.

### Step 5: Create the Generic Card Component

Start with the generic card variant — the uniform tile used in mixed grids and hubs:

```typescript
// components/testimonial/testimonial-generic-card.tsx

/**
 * Testimonial Generic Card Component
 *
 * Uniform card tile (`layoutType="generic"`).
 */
import type { Entry } from "contentful";

import { type TypedEntry, type WithClassName } from "@/components/rendering";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { resolveEntryUrl } from "@/lib/contentful";
import type { TypeTestimonialSkeleton } from "@/types/contentful";

// Define props using the generated type
type TestimonialGenericCardProps = WithClassName<TypedEntry<TypeTestimonialSkeleton>>;

export function TestimonialGenericCard(props: TestimonialGenericCardProps) {
  const { fields, className } = props;
  const { quote, author, company } = fields;
  const description = [quote && `“${quote}”`, company].filter(Boolean).join(" — ") || undefined;

  return (
    <CardLink
      href={resolveEntryUrl(props as Entry)}
      className={className}
      data-component="testimonial"
      data-variant="generic"
    >
      <CardHeader>
        <CardTitle>{author}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
    </CardLink>
  );
}
```

### Step 6: Create the Page Component (if needed)

If this content type has its own detail page:

```typescript
// components/testimonial/testimonial.tsx

/**
 * Testimonial Page Component
 *
 * Renders a full testimonial page with hero, story, and related content.
 */
import { ComponentResolver, LayoutResolver, type TypedEntry } from "@/components/rendering";
import { ContentfulRichText } from "@/components/rich-text";
import type { TypeTestimonialSkeleton } from "@/types/contentful";

type TestimonialProps = TypedEntry<TypeTestimonialSkeleton>;

export function Testimonial({ fields }: TestimonialProps) {
  const { quote, author, company, fullStory, relatedContent } = fields;

  return (
    <article data-component="testimonial" data-variant="page">
      <div className="stack container">
        <blockquote className="text-2xl font-medium">“{quote}”</blockquote>
        <p className="text-muted-foreground">
          {author}
          {company && ` — ${company}`}
        </p>

        {fullStory && <ContentfulRichText document={fullStory} className="readingMeasure" />}
      </div>

      {/* Related content routed through LayoutResolver (grid, carousel, etc.) */}
      {relatedContent && relatedContent.length > 0 && (
        <div className="stack container">
          <h2 className="sectionHeading">Related Stories</h2>
          <LayoutResolver layout="Default" items={relatedContent} itemLayoutType="generic" />
        </div>
      )}
    </article>
  );
}
```

The layout utility classes (`container`, `stack`, `readingMeasure`, `sectionHeading`) come from `app/globals.css`. Visual styling comes from Tailwind classes and `components/ui/*` primitives. Component-local styles, if needed, live in `*.module.css` next to the component and consume the design tokens defined in `app/globals.css`/`app/styles/theme-bridge.css` (e.g. `var(--muted-foreground)`, `var(--border)`).

### Step 7: Create the Index File

Export all variants from the index file:

```typescript
// components/testimonial/index.ts

/**
 * Testimonial Components
 *
 * Components for rendering testimonial content type.
 */

export { Testimonial } from "./testimonial";
export { TestimonialGenericCard } from "./testimonial-generic-card";
```

### Step 8: Register in the rendering configs

1. Add `"testimonial"` to `REGISTERED_CONTENT_TYPE_IDS` in `components/rendering/content-type-ids.ts`.

2. Create `components/rendering/configs/testimonial.ts`:

```typescript
import { Testimonial, TestimonialGenericCard } from "@/components/testimonial";
import type { TypeTestimonialSkeleton } from "@/types/contentful";

import type { ContentTypeRenderConfig } from "../component-registry-types";

const testimonialConfig: ContentTypeRenderConfig<TypeTestimonialSkeleton> = {
  typename: "testimonial",
  layouts: {
    generic: TestimonialGenericCard,
    page: Testimonial,
  },
};

export default testimonialConfig;
```

3. Import and append that default export in `components/rendering/configs/index.ts` (same pattern as the existing entries).

`component-registry.ts` picks this up automatically; you do not edit the big registry object by hand.

---

## Phase 3: Route (slug-routed types only)

Skip this phase if your content type is only ever rendered inside other pages (e.g. a component-only type like `mediaWrapper` or `quote`). If it has its own URL — `/testimonials/[slug]` — add a route.

### Step 9: Add a route file

Add `app/[locale]/testimonials/[slug]/page.tsx` following the same pattern as existing slug routes:

```typescript
// app/[locale]/testimonials/[slug]/page.tsx

/**
 * Testimonial Route
 *
 * Renders a testimonial entry by slug.
 *
 * Route: /[locale]/testimonials/[slug]
 */
import type { Metadata } from "next";
import { draftMode } from "next/headers";

import { ContentSlugPage, buildContentPageMetadata } from "@/lib/contentful";

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const { isEnabled } = await draftMode();
  return buildContentPageMetadata("testimonial", slug, locale, isEnabled);
}

export default async function TestimonialRoute({ params }: PageProps) {
  const { locale, slug } = await params;
  const { isEnabled: isPreview } = await draftMode();

  return (
    <ContentSlugPage
      contentType="testimonial"
      slug={slug}
      locale={locale}
      preview={isPreview}
    />
  );
}
```

If the page needs extra data (related content, geocoding, etc.), use `resolveExtraProps`. See `docs/patterns/locales-and-routing.md` and the existing route files for examples.

### Step 10: Test Your Component

Your component is now ready to use:

```tsx
// In a page or other component
import { ComponentResolver } from "@/components/rendering";

// Renders as a generic card (default layoutType)
<ComponentResolver data={testimonialEntry} />

// Renders as full page
<ComponentResolver data={testimonialEntry} layoutType="page" />
```

Visit `/en-US/testimonials/[slug]` to verify the route works end to end.

---

## Adding More Variants

You can add additional variants for different contexts:

```typescript
// components/testimonial/testimonial-featured.tsx
export function TestimonialFeatured({ fields }: TestimonialProps) {
  // A larger, more prominent variant
}

// components/testimonial/testimonial-minimal.tsx
export function TestimonialMinimal({ fields }: TestimonialProps) {
  // A compact variant with just the quote
}
```

Export them from `index.ts`:

```typescript
export { Testimonial } from "./testimonial";
export { TestimonialGenericCard } from "./testimonial-generic-card";
export { TestimonialFeatured } from "./testimonial-featured";
export { TestimonialMinimal } from "./testimonial-minimal";
```

Register the new variants in `configs/testimonial.ts` (same file as in Step 5):

```typescript
const testimonialConfig: ContentTypeRenderConfig<TypeTestimonialSkeleton> = {
  typename: "testimonial",
  layouts: {
    generic: TestimonialGenericCard,
    page: Testimonial,
    editorial: TestimonialEditorialCard,
    "inline-block": TestimonialMinimal,
  },
};
```

## Checklist

Before you're done, make sure you've:

**Contentful & config**

- [ ] Content type created and published in Contentful
- [ ] Added to `CONTENT_TYPES` in `lib/contentful/config.ts` with correct `prefix` and `label`
- [ ] Ran `bun run generate:types` and committed the generated types

**Component**

- [ ] Created the component folder under `components/`
- [ ] Created at least a `generic` variant (`*-generic-card.tsx`)
- [ ] Created an `index.ts` that exports all variants
- [ ] Added JSDoc comments explaining the component
- [ ] Registered in `content-type-ids.ts`, `configs/<typename>.ts`, and `configs/index.ts`
- [ ] Added `data-component` and `data-variant` attributes for debugging (see [Component Debugging](./overview.md#component-debugging-with-data-attributes))
- [ ] Handled optional fields safely
- [ ] Used `ComponentResolver` for nested entries
- [ ] Tagged text / rich text / media fields with `{...getProps("fieldId")}` from `usePreviewProps` (temporary until Content Source Maps return — see [Inspector mode](../contentful/content-preview.md#inspector-mode-manual-tagging))

**Route (slug-routed types only)**

- [ ] Added `app/[locale]/{prefix}/[slug]/page.tsx` using `ContentSlugPage`
- [ ] `generateMetadata` calls `buildContentPageMetadata`

**Verify**

- [ ] Card renders correctly in a listing context
- [ ] Page renders correctly at `/en-US/{prefix}/[slug]`
- [ ] Draft mode preview works via `/api/enable-draft`

## Common Patterns

### Handling Missing Images

```tsx
{
  image ? (
    <ComponentResolver data={image} />
  ) : (
    <div className="bg-muted text-muted-foreground flex h-48 items-center justify-center">
      <span>No image</span>
    </div>
  );
}
```

### Linking to Detail Pages

`CardLink` wraps its children in a clickable link with hover styling — no separate button needed. Use `resolveEntryUrl` to compute the destination from any entry with a slug or `internalTarget`:

```tsx
import type { Entry } from "contentful";

import { CardHeader, CardTitle } from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { resolveEntryUrl } from "@/lib/contentful";

function TestimonialGenericCard(props: TestimonialGenericCardProps) {
  return (
    <CardLink href={resolveEntryUrl(props as Entry)}>
      <CardHeader>
        <CardTitle>{props.fields.author}</CardTitle>
      </CardHeader>
    </CardLink>
  );
}
```

For cards that need an explicit button instead of a whole-card link (e.g. the `card` or `editorial` layouts), use `Button asChild` wrapping a `next/link`:

```tsx
import Link from "next/link";

import { Button } from "@/components/ui/button";

<Button variant="default" size="responsive" asChild>
  <Link href={resolveEntryUrl(props as Entry)}>Read More</Link>
</Button>;
```

### Using Microcopy

Use microcopy for user-facing text that content editors should be able to change. See [Global Settings and Microcopy](../patterns/global-settings.md) for full documentation.

```tsx
import Link from "next/link";

import { useMicrocopy } from "@/components/global-settings";
import { Button } from "@/components/ui/button";
import { CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

function TestimonialGenericCard({ fields }: TestimonialGenericCardProps) {
  const { getByKey } = useMicrocopy();
  const readMoreLabel = getByKey("testimonial.readMore", "Read more");

  return (
    <>
      <CardHeader>
        <CardTitle>{fields.author}</CardTitle>
        <CardDescription>{fields.company}</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button variant="secondary" size="sm" asChild>
          <Link href="#">{readMoreLabel}</Link>
        </Button>
      </CardFooter>
    </>
  );
}
```

## Troubleshooting

### "No component registered" warning

Make sure you:

1. Added the Contentful id to `content-type-ids.ts`
2. Added or updated `configs/<typename>.ts` and included it in `configs/index.ts`
3. Used the correct content type ID for `typename` (check `types/contentful/`)

### TypeScript errors on fields

Make sure you:

1. Ran `bun run generate:types` after creating the content type
2. Imported the correct skeleton type from `@/types/contentful`
3. Used `TypedEntry<T>` for the props type

### Component renders as Debug

This happens when:

1. The content type ID in the registry doesn't match the Contentful content type
2. The layout type you're using isn't registered

Check the content type ID in `types/contentful/TypeXxx.ts`:

```typescript
export type TypeTestimonialSkeleton = EntrySkeletonType<TypeTestimonialFields, "testimonial">;
//                                                                              ^^^^^^^^^^^
// This is the content type ID to use in the registry
```

## Next Steps

- [Component Overview](./overview.md) - Review the component architecture
- [Layout System](./layouts.md) - Render collections with LayoutResolver
- [Global Settings](../patterns/global-settings.md) - Use microcopy and settings
- [Image Handling](../patterns/image-handling.md) - Work with Contentful images
