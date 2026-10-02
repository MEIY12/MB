# Layout System

This document explains how to use the Layout Resolver to render collections of content items in different arrangements.

## Overview

The layout system has two main parts:

1. **LayoutResolver** (`layout-resolver.tsx`) - Renders a collection of items using a specified layout
2. **Layout Registry** (`layout-registry.ts`) - Maps layout names to layout components

While `ComponentResolver` handles **what** to render (individual items), `LayoutResolver` handles **how** items are arranged (grid, carousel, tabs, etc.).

## Quick Start

```tsx
import { LayoutResolver, type CollectionLayoutType, type CollectionItem } from "@/components/rendering";

// Render items in a grid (Default)
<LayoutResolver
  layout="Default"
  items={items as CollectionItem[]}
/>

// Render items in a carousel
<LayoutResolver
  layout="Carousel"
  items={items as CollectionItem[]}
/>

// Specify how individual items should render
<LayoutResolver
  layout="Default"
  items={items as CollectionItem[]}
  itemLayoutType="editorial"
/>
```

## LayoutResolver Props

| Prop             | Type                   | Required | Description                                                                    |
| ---------------- | ---------------------- | -------- | ------------------------------------------------------------------------------ |
| `layout`         | `CollectionLayoutType` | Yes      | The layout arrangement (e.g., "Default", "Carousel")                           |
| `items`          | `CollectionItem[]`     | Yes      | Array of Contentful entries to render                                          |
| `itemLayoutType` | `LayoutType`           | No       | How to render individual items (overrides auto-resolution)                     |
| `isCurated`      | `boolean`              | No       | CuratedCollection context — affects Default item layout resolution             |
| `variant`        | `LayoutVariant`        | No       | Grid column config (`"optimal"`, `"block"`) or carousel `"single"` / `"multi"` |
| `className`      | `string`               | No       | Additional CSS classes for the layout wrapper                                  |

## Available Layouts

| Layout Name | Component         | Description                     |
| ----------- | ----------------- | ------------------------------- |
| `Default`   | `GridLayout`      | Responsive grid layout          |
| `Carousel`  | `CarouselLayout`  | Single-item full-width carousel |
| `Accordion` | `AccordionLayout` | Expandable/collapsible sections |
| `Tabs`      | `TabsLayout`      | Tabbed navigation between items |

## The `collection` Content Type

`collection` replaces the `curatedCollection` / `basicCollection` split. Its CMS `layout` dropdown has its own values, which `components/collection/collection.tsx` (`resolveCollectionLayout`) maps onto the registry layouts above. These strings must match the Contentful dropdown exactly.

| CMS layout          | `LayoutResolver` layout | `variant` | Item `layoutType`                     |
| ------------------- | ----------------------- | --------- | ------------------------------------- |
| `Default`           | `Default`               | `optimal` | auto (1 → `hero`, 2+ → `card`)        |
| `Analogous`         | `Default`               | `optimal` | `generic`                             |
| `Grid`              | `Grid`                  | —         | auto (`card`)                         |
| `Carousel (Full)`   | `Carousel`              | `single`  | `hero`                                |
| `Carousel (Multi)`  | `Carousel`              | `multi`   | `editorial`                           |
| `Stack`             | `Default`               | `block`   | `editorial`                           |
| `Alternating Stack` | `Default`               | `block`   | `editorial`, Left/Right alternating   |
| `Accordion`         | `Accordion`             | —         | `accordion` (fallback row, see below) |
| `Tabs`              | `Tabs`                  | —         | `panel`                               |

`theme` (Default / Subtle / Emphasized) applies to every layout, including Accordion and Tabs. The styles live in `components/ui/section-theme.ts` (`sectionVariants`), shared with `dynamicCollection` so the two always match. Subtle and Emphasized are full-bleed bands: a viewport-wide `::before` sits behind the content, so the background spans edge to edge while content stays in the container. Both use the same `py-24` padding.

**Row and tab titles:** Accordion fallback rows and Tabs triggers get their label from `getEntryDisplayTitle` (`lib/contentful/utils.ts`). It checks `question`, `heading`, `title`, `name`, `label` in that order, with per-type rules first for entries that lack those fields:

| Content type   | Title                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| `person`       | `firstName lastName`                                                                                         |
| `location`     | `locationName`                                                                                               |
| `mediaWrapper` | `altText`                                                                                                    |
| `quote`        | Quote text without surrounding quotes, cut to 60 chars with `…`; falls back to the first attribution's title |

When adding an item type to a collection and its label comes out as "Untitled", add a case there.

**Accordion fallback:** only `event`, `faqItem`, `flexFragment`, and `supportArticle` register an `accordion` layout. `AccordionLayout` wraps any other item type in a generic `AccordionItem` (trigger = the entry's display title, content = its `generic` layout) so Radix never receives a non-`AccordionItem` child.

## Item Layout Resolution (`Default`)

When `itemLayoutType` is omitted, `resolveItemLayoutType` picks the card variant:

| Context                         | 1 item | 2+ items |
| ------------------------------- | ------ | -------- |
| contentHub / standard           | `card` | `card`   |
| CuratedCollection (`isCurated`) | `hero` | `card`   |

## How It Works

When you use `LayoutResolver`:

1. Validates that items exist and a layout type is provided
2. Looks up the layout component from `layoutRegistry`
3. Gets the appropriate variant for grid layouts
4. Resolves item layout type (unless explicitly overridden)
5. Renders the layout component with items wrapped in an error boundary

```
┌─────────────────────────────────────────────────────┐
│                  LayoutResolver                     │
│                                                     │
│  1. Validate items and layout type                  │
│  2. Look up component in layoutRegistry             │
│  3. Get variant from layoutVariantMap               │
│  4. Resolve itemLayoutType                          │
│  5. Render layout with items                        │
└─────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────┐
│              Layout Component                       │
│  (GridLayout, CarouselLayout, etc.)                 │
│                                                     │
│  Receives: items, itemLayoutType, variant           │
│  Renders: ComponentResolver for each item           │
└─────────────────────────────────────────────────────┘
```

## Real-World Example

Here's how `BasicCollection` uses `LayoutResolver`:

```tsx
import {
  type CollectionItem,
  type CollectionLayoutType,
  LayoutResolver,
} from "@/components/rendering";

export function BasicCollection({ fields }: BasicCollectionProps) {
  const { heading, items, layout } = fields;

  return (
    <Section>
      <h2>{heading}</h2>
      <LayoutResolver
        layout={layout as CollectionLayoutType}
        items={(items ?? []) as CollectionItem[]}
      />
    </Section>
  );
}
```

The `layout` field from Contentful (e.g., "Default", "Carousel") maps to the layout registry so content editors can control the arrangement.

## LayoutResolver vs ComponentResolver

Use **ComponentResolver** when:

- Rendering a single Contentful entry
- You don't know the content type ahead of time
- Rendering nested/referenced entries

Use **LayoutResolver** when:

- Rendering a collection of items
- You need a specific arrangement (grid, carousel, tabs)
- The layout is controlled by a Contentful field

They work together:

```tsx
// LayoutResolver handles the arrangement
<LayoutResolver layout="Default" items={items} itemLayoutType="editorial" />;

// Inside GridLayout, ComponentResolver handles each item:
{
  items.map((item) => <ComponentResolver key={item.sys.id} data={item} layoutType="editorial" />);
}
```

## Adding a New Layout

### Step 1: Create the Layout Component

Create a new file in `components/rendering/layouts/`:

```tsx
// components/rendering/layouts/masonry-layout.tsx
import { ComponentResolver } from "@/components/rendering/component-resolver";
import type { LayoutComponentProps } from "@/components/rendering/layout-registry";

import styles from "./masonry-layout.module.css";

type MasonryLayoutProps = LayoutComponentProps & {
  columns?: number;
};

export function MasonryLayout({ items, itemLayoutType, className }: MasonryLayoutProps) {
  if (!items || items.length === 0) return null;

  return (
    <div className={`${styles.masonry} ${className ?? ""}`}>
      {items.map((item) => (
        <div key={item.sys.id} className={styles.item}>
          <ComponentResolver data={item} layoutType={itemLayoutType} />
        </div>
      ))}
    </div>
  );
}
```

### Step 2: Export from Index

Add to `components/rendering/layouts/index.ts`:

```tsx
export { MasonryLayout } from "./masonry-layout";
```

### Step 3: Register the Layout

Add to `layout-registry.ts`:

```typescript
// Add to imports
import { MasonryLayout } from "./layouts";

// Add to CollectionLayoutType union
export type CollectionLayoutType = "Default" | "Masonry"; // Add new layout type
// ... other types

// Add to layoutRegistry
export const layoutRegistry: LayoutRegistry = {
  // ... existing layouts
  Masonry: MasonryLayout,
};
```

### Step 4: Add Variant (if needed)

If your layout has variants, add to `layoutVariantMap`:

```typescript
export const layoutVariantMap: Partial<Record<CollectionLayoutType, LayoutVariant>> = {
  // ... existing mappings
  Masonry: "default", // or create a new variant type
};
```

## Layout Component Requirements

All layout components receive these base props:

```typescript
type LayoutComponentProps = {
  /** Items to render in the layout */
  items: CollectionItem[];
  /** Layout type passed to ComponentResolver (affects item rendering) */
  itemLayoutType?: LayoutType;
  /** Additional class names for the layout wrapper */
  className?: string;
};
```

Layout components may also receive a `variant` prop for layouts that support multiple configurations (like `GridLayout`).

## Best Practices

### 1. Handle Empty Items

Always check for empty items:

```tsx
if (!items || items.length === 0) return null;
```

### 2. Use ComponentResolver for Items

Always render items through `ComponentResolver`:

```tsx
// Good - uses the rendering system
<ComponentResolver key={item.sys.id} data={item} layoutType={itemLayoutType} />

// Bad - bypasses the rendering system
<MyCard key={item.sys.id} {...item} />
```

### 3. Pass Through itemLayoutType

Allow the parent to control how items render:

```tsx
export function MyLayout({ items, itemLayoutType }: LayoutComponentProps) {
  return items.map((item) => (
    <ComponentResolver
      key={item.sys.id}
      data={item}
      layoutType={itemLayoutType ?? "generic"} // Fallback to generic
    />
  ));
}
```

### 4. Support className

Allow styling customization:

```tsx
export function MyLayout({ items, className }: LayoutComponentProps) {
  return <div className={`${styles.layout} ${className ?? ""}`}>{/* ... */}</div>;
}
```

## Troubleshooting

### Layout Not Rendering

1. Check that the layout name matches exactly (case-sensitive)
2. Verify items is a non-empty array with valid entries
3. Check the console for warnings from LayoutResolver

### Wrong Layout Appearing

1. Verify the layout name in Contentful matches the registry key
2. Check that you haven't misspelled the layout name

### Items Rendering Incorrectly

1. Check that `itemLayoutType` matches a registered component variant
2. Verify items have the expected content type
3. Check `components/rendering/configs/` (and `LayoutType` in `component-registry-types.ts`) for the correct layout mappings

## Next Steps

- [Component Overview](./overview.md) - Learn about the component architecture
- [Adding Components](./adding-components.md) - Create new content components
