# Component Architecture Overview

This document explains how components are organized and how they render Contentful content.

## Component Types

### Content Components

Content components render Contentful entries. They:

- Live in their own folders under `components/` (e.g., `components/blog-post/`)
- Have an `index.ts` barrel file that exports all variants
- Are registered via per-type files in `components/rendering/configs/` (see [Adding Components](./adding-components.md))
- Use `TypedEntry<T>` for type-safe props
- Can be rendered via `ComponentResolver`

Examples: `BlogPost`, `CaseStudy`, `Person`, `Quote`

### UI Primitives

Reusable UI primitives live in `components/ui/` — `Button`, `Card`, `Accordion`, `Tabs`, `Carousel`, `NavigationMenu`, `Avatar`, `Breadcrumb`, `CollectionHeader`, `IconText`, `PhosphorIcon`, and more. They're built with Tailwind CSS, Radix UI primitives, and `class-variance-authority` (CVA) for variants, and combined with `cn()` from `lib/utils.ts` for class merging.

## Folder Structure

```
components/
├── blog-post/                 # Content component
│   ├── blog-post.tsx              # Page
│   ├── blog-post-generic-card.tsx  # generic → uniform Card tile
│   ├── blog-post-card.tsx         # card → type-specific Card
│   ├── blog-post-hero.tsx         # hero → two-column promo band
│   ├── blog-post-editorial-card.tsx # editorial → 50/50 Card
│   └── index.ts
├── person/
│   ├── person.tsx
│   ├── person-generic-card.tsx
│   ├── person-card.tsx
│   ├── person-avatar.tsx
│   └── index.ts
├── ui/                            # Reusable UI primitives
│   ├── button.tsx, card.tsx, card-link.tsx, badge.tsx
│   ├── accordion.tsx, tabs.tsx, navigation-menu.tsx, carousel.tsx
│   ├── avatar.tsx, breadcrumb.tsx, collection-header.tsx
│   ├── icon-text.tsx, phosphor-icon.tsx
│   └── ...
├── rendering/                    # The rendering system
│   ├── configs/                  # One file per Contentful type → layout → component
│   ├── content-type-ids.ts       # Canonical ids + ContentTypeId union
│   ├── component-registry-types.ts # LayoutType, ContentTypeRenderConfig, etc.
│   ├── component-registry.ts     # Builds componentRegistry from configs
│   ├── component-resolver.tsx    # Renders any Contentful entry
│   ├── layout-registry.ts        # Maps layout names to layout components
│   ├── layout-resolver.tsx       # Renders collections in layouts
│   ├── layouts/                  # Layout components (grid, carousel, etc.)
│   ├── types.ts
│   └── index.ts
```

## The Rendering System

The rendering system consists of key files in `components/rendering/`:

- **Component Registry/Resolver** - Maps content types to components and renders individual entries
- **Layout Registry/Resolver** - Maps layout names to layout components and renders collections

### 1. Component registry (`configs/` + `component-registry.ts`)

Each Contentful content type has a small config module under `components/rendering/configs/` (for example `blog-post.ts`). It exports a `ContentTypeRenderConfig` for the correct skeleton: a `typename` matching the Contentful id, and `layouts` mapping each `LayoutType` directly to a component (`generic: BlogPostGenericCard`).

`content-type-ids.ts` lists every registered id once; that list drives the `ContentTypeId` union so typos in `typename` fail at compile time.

`component-registry.ts` imports `configs/index.ts` and exposes the merged `componentRegistry` object the resolver has always used.

### 2. Layout Types

Layout types tell the system which variant of a component to render:

| Layout Type      | Use Case                                            | Example                       |
| ---------------- | --------------------------------------------------- | ----------------------------- |
| `generic`        | Uniform card tile (same shell across content types) | Mixed content hub grid        |
| `card`           | Type-specific card, no description                  | Homogeneous case-study grid   |
| `page`           | Full page (header band + body)                      | Blog post detail page         |
| `hero`           | Embedded CMS hero / Stack (two-column promo band)   | Unique-page hero field, Stack |
| `editorial`      | 50/50 promo card; carousels use this                | Carousel slide / 50/50 promo  |
| `embedded-block` | Rich text embeds                                    | CTA in article body           |
| `inline-block`   | Inline elements                                     | Disclaimer markers            |
| `avatar`         | Small avatar display                                | Author byline                 |
| `compact`        | Dense byline / attribution                          | Author name + role            |
| `accordion`      | Accordion row                                       | FAQ / event accordion         |
| `panel`          | Tab panel                                           | Tabs layout item              |

### 3. Component Resolver (`component-resolver.tsx`)

Takes any Contentful entry and renders the correct component:

```tsx
import { ComponentResolver } from "@/components/rendering";

// Render as a generic (uniform) card
<ComponentResolver data={blogPostEntry} />

// Render as a full page
<ComponentResolver data={blogPostEntry} layoutType="page" />

// Pass additional props
<ComponentResolver
  data={blogPostEntry}
  layoutType="page"
  extraProps={{ priority: true }}
/>
```

### 4. Layout Resolver (`layout-resolver.tsx`)

Renders a collection of items using a specified layout arrangement:

```tsx
import { LayoutResolver, type CollectionLayoutType, type CollectionItem } from "@/components/rendering";

// Render items in a grid
<LayoutResolver
  layout="Default"
  items={items as CollectionItem[]}
/>

// Render items in a carousel with specific item rendering
<LayoutResolver
  layout="Carousel"
  items={items as CollectionItem[]}
  itemLayoutType="editorial"
/>
```

While `ComponentResolver` handles **individual items**, `LayoutResolver` handles **how collections are arranged**. See [Layout System](./layouts.md) for full documentation.

## How It Works

When you use `ComponentResolver`:

1. It extracts the content type from `entry.sys.contentType.sys.id`
2. Looks up the component in `componentRegistry` (assembled from `configs/`)
3. Selects the variant based on `layoutType`
4. Falls back to `generic` if the requested layout doesn't exist
5. Falls back to `Debug` component if no component is registered
6. Wraps the component in an error boundary

```
┌─────────────────────────────────────────────────────┐
│                 ComponentResolver                   │
│                                                     │
│  1. Extract contentType from entry.sys              │
│  2. Look up in componentRegistry                    │
│  3. Select variant by layoutType                    │
│  4. Render component with entry data                │
└─────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────┐
│              componentRegistry                      │
│         (materialized from configs/*.ts)            │
│                                                     │
│  blogPost: { generic, card, page, editorial, … }    │
└─────────────────────────────────────────────────────┘
```

## Content Component Structure

A typical content component follows this pattern:

```typescript
// components/blog-post/blog-post-generic-card.tsx

/**
 * Blog Post Simple Card Component
 *
 * Renders a blog post as a compact card with image, title, and date.
 */
import { ComponentResolver, type TypedEntry } from "@/components/rendering";
import type { TypeBlogPostSkeleton } from "@/types/contentful";

// 1. Define props using TypedEntry
type BlogPostGenericCardProps = TypedEntry<TypeBlogPostSkeleton>;

// 2. Destructure fields for type-safe access
export function BlogPostGenericCard({ fields }: BlogPostGenericCardProps) {
  const { title, slug, editorialThumbnail, publishDate } = fields;

  return (
    <article>
      <h2>{title}</h2>
      <time>{publishDate}</time>

      {/* 3. Use ComponentResolver for nested entries */}
      {editorialThumbnail && (
        <ComponentResolver data={editorialThumbnail} />
      )}
    </article>
  );
}
```

### Key Patterns

**1. TypedEntry for props**: Provides full type safety for Contentful fields.

**2. Destructure fields**: Makes the component cleaner and enables autocomplete.

**3. ComponentResolver for nested content**: Renders linked entries without knowing their type.

**4. Optional field handling**: Always check if optional fields exist before rendering.

## Rendering Nested Content

Components often contain references to other entries. **Always use `ComponentResolver` to render reference fields** - never render referenced content directly.

```tsx
function BlogPost({ fields }: BlogPostProps) {
  const { title, author, relatedContent } = fields;

  return (
    <article>
      <h1>{title}</h1>

      {/* Render author as avatar */}
      {author?.map((person) => (
        <ComponentResolver key={person.sys?.id} data={person} layoutType="avatar" />
      ))}

      {/* Render related content as cards */}
      {relatedContent?.map((item) => (
        <ComponentResolver key={item.sys?.id} data={item} />
      ))}
    </article>
  );
}
```

### Why Always Use ComponentResolver for References?

**1. Future-proofs your code**: Content models change over time. A reference field that only allows "Person" today might allow "Organization" tomorrow. ComponentResolver automatically handles any content type.

```tsx
// Bad - breaks if content model changes to allow other types
{
  author && <PersonAvatar {...author} />;
}

// Good - works with any content type
{
  author && <ComponentResolver data={author} layoutType="avatar" />;
}
```

**2. Handles unresolved links**: ComponentResolver safely returns `null` for unpublished or deleted entries.

**3. Provides consistent behavior**: All referenced content goes through the same rendering pipeline.

## ComponentResolver as a Central Integration Point

The `ComponentResolver` is more than just a component lookup - it's a central place to add cross-cutting concerns that apply to all rendered content.

### Live Preview Support

The resolver automatically handles Contentful's live preview:

```typescript
export function ComponentResolver({ data, layoutType }) {
  // Updates in real-time when editing in Contentful
  const liveData = useContentfulLiveUpdates(data);

  // ... rest of the logic
}
```

Editors can see their changes immediately without refreshing the page.

#### When You Need Manual Live Update Subscriptions

The `ComponentResolver` subscribes to live updates on the **entry it receives**. However, if your component reads data from a **nested entry** before passing it to `ComponentResolver`, those values won't update in real-time.

**The Problem:**

```tsx
function CallToActionEditorialCard({ fields }: CallToActionEditorialCardProps) {
  const { editorialThumbnail } = fields;

  // ❌ This reads from the ORIGINAL nested entry data
  // Changes to accentColor in Contentful won't reflect until refresh
  const accentColorHex = extractMediaAccentColor(editorialThumbnail);

  return (
    <header style={{ backgroundColor: accentColorHex }}>
      {/* This DOES get live updates because it goes through ComponentResolver */}
      <ComponentResolver data={editorialThumbnail} />
    </header>
  );
}
```

**The Solution:**

Subscribe to live updates on nested entries when you read their fields:

```tsx
import { useContentfulLiveUpdates } from "@contentful/live-preview/react";

function CallToActionEditorialCard({ fields }: CallToActionEditorialCardProps) {
  const { editorialThumbnail } = fields;

  // ✅ Subscribe to live updates on the nested entry
  const liveEditorialThumbnail = useContentfulLiveUpdates(editorialThumbnail);

  // ✅ Now this updates in real-time
  const accentColorHex = extractMediaAccentColor(liveEditorialThumbnail);

  return (
    <header style={{ backgroundColor: accentColorHex }}>
      <ComponentResolver data={liveEditorialThumbnail} />
    </header>
  );
}
```

**When to use this pattern:**

| Scenario                                                   | Need `useContentfulLiveUpdates`? |
| ---------------------------------------------------------- | -------------------------------- |
| Passing nested entry directly to `ComponentResolver`       | No - resolver handles it         |
| Reading `.fields.someProperty` from a nested entry         | **Yes**                          |
| Computing derived values (colors, themes) from nested data | **Yes**                          |
| Using nested entry data to style the parent component      | **Yes**                          |

**Key insight:** Think of `useContentfulLiveUpdates` as a "subscription" to changes on a specific entry. When `ComponentResolver` wraps an entry, only that component sees updates. If you read data from a nested entry _before_ passing it to the resolver, you're reading stale data.

### Error Boundaries

Every component is wrapped in an error boundary, so a single component crash won't break the entire page:

```typescript
return (
  <ErrorBoundary fallback={<ComponentErrorFallback />}>
    <Component {...liveData} {...extraProps} />
  </ErrorBoundary>
);
```

### Adding New Cross-Cutting Concerns

If you need to add behavior to all components (analytics, feature flags, A/B testing), the ComponentResolver is the place to do it. This is a key architectural pattern - by routing all content through one point, you get a single place to add application-wide behavior.

This isn't hypothetical — it's exactly how personalization and analytics are wired in via `OptimizedEntryWrapper`, which every resolved entry passes through:

```tsx
return (
  <ErrorBoundary fallback={<ComponentErrorFallback />}>
    <OptimizedEntryWrapper data={liveData} as={layoutType === "inline-block" ? "span" : "div"}>
      {(resolvedEntry) => <Component {...resolvedEntry} {...extraProps} />}
    </OptimizedEntryWrapper>
  </ErrorBoundary>
);
```

Because it lives here rather than per-content-type, any component you register through the normal config flow gets analytics tracking and personalization for free — no extra step. See [Optimization](../patterns/optimization.md) for the full picture.

## Common Pitfalls

### Forgetting to Register Components

If a component isn't registered, it will render as a Debug component. Add its Contentful id to `content-type-ids.ts`, add `configs/my-new-component.ts`, and register that default export in `configs/index.ts` (see [Adding Components](./adding-components.md)).

```typescript
// components/rendering/configs/my-new-component.ts
const myNewComponentConfig: ContentTypeRenderConfig<TypeMyNewComponentSkeleton> = {
  typename: "myNewComponent",
  layouts: {
    generic: MyNewComponentCard,
    page: MyNewComponent,
  },
};
export default myNewComponentConfig;
```

### Not Handling Optional Fields

Contentful fields can be optional. Always check before rendering:

```tsx
// Bad - may crash
<div>{fields.optionalField.value}</div>;

// Good - safe
{
  fields.optionalField && <div>{fields.optionalField.value}</div>;
}
```

### Rendering Unresolved Links

Linked entries may not be resolved if they're unpublished or deleted:

```tsx
// The ComponentResolver handles this automatically
// It returns null for unresolved entries
<ComponentResolver data={maybeUnresolvedEntry} />
```

## Component Debugging with Data Attributes

All components include `data-component` and `data-variant` attributes on their root elements to help with debugging and identifying what's rendering on the frontend.

### Attribute Structure

```html
<!-- Page components -->
<article data-component="blog-post" data-variant="page">...</article>

<!-- Card components -->
<div data-component="blog-post" data-variant="generic">...</div>
<a data-component="event" data-variant="editorial">...</a>

<!-- Other variants -->
<div data-component="person" data-variant="avatar">...</div>
<div data-component="quote" data-variant="generic">...</div>
```

### Available Components and Variants

| Component            | Variants                                                             |
| -------------------- | -------------------------------------------------------------------- |
| `blog-post`          | `page`, `generic`, `card`, `hero`, `editorial`                       |
| `person`             | `page`, `generic`, `card`, `hero`, `editorial`, `compact`, `avatar`  |
| `organization`       | `generic`, `hero`, `editorial`, `compact`, `avatar`                  |
| `event`              | `page`, `generic`, `card`, `hero`, `editorial`, `accordion`, `panel` |
| `location`           | `page`, `generic`, `card`, `hero`, `editorial`                       |
| `case-study`         | `page`, `generic`, `card`, `hero`, `editorial`                       |
| `support-article`    | `page`, `generic`, `accordion`, `panel`                              |
| `unique-page`        | `page`, `generic`                                                    |
| `content-hub`        | `page`, `generic`, `editorial`                                       |
| `call-to-action`     | `generic`, `card`, `hero`, `editorial`, `embedded-block`             |
| `quote`              | `generic`, `hero`, `editorial`                                       |
| `flex-fragment`      | `generic`, `accordion`, `panel`                                      |
| `faq-item`           | `generic`, `accordion`                                               |
| `curated-collection` | `generic`                                                            |
| `basic-collection`   | `generic`                                                            |
| `collection`         | `generic`                                                            |
| `dynamic-collection` | `generic`                                                            |
| `alert`              | `generic`                                                            |
| `factoid`            | `generic`                                                            |
| `media-wrapper`      | `generic`                                                            |

### Using Data Attributes in Browser DevTools

These attributes make it easy to identify and select components in your browser's developer tools:

```javascript
// Select all components of a specific type
document.querySelectorAll('[data-component="blog-post"]');

// Select all components with a specific variant
document.querySelectorAll('[data-variant="editorial"]');

// Select a specific component + variant combination
document.querySelectorAll('[data-component="event"][data-variant="generic"]');

// Count all page-level components
document.querySelectorAll('[data-variant="page"]').length;
```

### CSS Targeting

You can also use these attributes for debugging styles:

```css
/* Highlight all editorial cards */
[data-variant="editorial"] {
  outline: 2px dashed red;
}

/* Style all event components */
[data-component="event"] {
  background: rgba(255, 0, 0, 0.1);
}
```

## Next Steps

- [Adding Components](./adding-components.md) - Step-by-step guide to creating new components
- [Layout System](./layouts.md) - Learn how to arrange collections with LayoutResolver
- [Queries](../contentful/queries.md) - Learn how components get their data
- [Optimization](../patterns/optimization.md) - Personalization + analytics wired into ComponentResolver
