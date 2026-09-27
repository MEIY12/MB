# Global Settings and Microcopy

This document explains how to use global app configuration and UI strings managed in Contentful.

## Overview

Global settings and microcopy are fetched from Contentful at the layout level and made available to all components via React Context.

- **Global Settings**: App-wide configuration like navigation, footer content, and default SEO
- **Microcopy**: Key-value pairs for UI strings (labels, button text, error messages)

## Setup

The `GlobalSettingsProvider` wraps the app in the layout:

```tsx
// app/[locale]/layout.tsx
import { GlobalSettingsProvider } from "@/components/global-settings";
import { DEFAULT_SETTINGS_NAME, getMicrocopy, getSettingsByName } from "@/lib/contentful";

export default async function Layout({ children }) {
  const settings = await getSettingsByName(DEFAULT_SETTINGS_NAME, locale);
  const microcopy = await getMicrocopy(locale);

  return (
    <GlobalSettingsProvider settings={settings} microcopy={microcopy}>
      {children}
    </GlobalSettingsProvider>
  );
}
```

`DEFAULT_SETTINGS_NAME` is exported from `lib/contentful/config.ts` — always use the constant instead of hardcoding the entry name.

## Using Global Settings

### Basic Usage

Access all global settings with `useGlobalSettings()`:

```tsx
import { useGlobalSettings } from "@/components/global-settings";

function NavBar() {
  const { settings } = useGlobalSettings();

  return (
    <nav>
      {/* Access any field from global settings */}
      {settings?.fields.navigation}
    </nav>
  );
}
```

### Selector Pattern (Recommended)

For better performance, use `useGlobalSettingsSelector()` to select only the data you need:

```tsx
import { useCallback } from "react";

import { useGlobalSettingsSelector } from "@/components/global-settings";

function Footer() {
  // Only re-renders when copyright changes, not when other settings change
  const copyright = useGlobalSettingsSelector(useCallback((s) => s?.fields.copyright, []));

  return <footer>{copyright}</footer>;
}
```

### Why Use Selectors?

When you use `useGlobalSettings()`, your component re-renders whenever _any_ part of global settings changes. With selectors:

- Your component only re-renders when the selected data changes
- This is especially important for components high in the tree (like headers/footers)
- The `useCallback` ensures the selector function is stable

### Convenience Hooks

For commonly accessed data, use the provided convenience hooks:

```tsx
import { useDefaultSeoMetadata } from "@/components/global-settings";

function PageHead() {
  const seo = useDefaultSeoMetadata();
  return <title>{seo?.fields.title}</title>;
}
```

## Using Microcopy

Microcopy entries are key-value pairs for UI strings. This lets content editors manage labels, button text, and messages without code changes. This is especially useful for multi locale projects.

### Basic Usage

```tsx
import { useMicrocopy } from "@/components/global-settings";

function BlogSection() {
  const { getByKey } = useMicrocopy();

  // Without fallback - may return undefined
  const label = getByKey("blog.relatedPosts");

  // With fallback - always returns a string
  const labelWithFallback = getByKey("blog.relatedPosts", "Related Posts");

  return <h2>{labelWithFallback}</h2>;
}
```

### Fallbacks

Always provide a fallback for microcopy values:

```tsx
// May render nothing if key doesn't exist
<h2>{getByKey("blog.title")}</h2>

// Always renders something meaningful
<h2>{getByKey("blog.title", "Latest Posts")}</h2>
```

### Common Use Cases

```tsx
function ContactForm() {
  const { getByKey } = useMicrocopy();

  return (
    <form>
      <label>{getByKey("form.name", "Name")}</label>
      <label>{getByKey("form.email", "Email")}</label>
      <button type="submit">{getByKey("form.submit", "Send")}</button>
    </form>
  );
}
```

### Organizing Microcopy Keys

Use a consistent naming convention for microcopy keys:

```
section.element.variant
```

Examples:

- `blog.readMore` - "Read more" link in blog section
- `form.submit.loading` - Submit button text when loading
- `nav.menu.open` - "Open menu" label
- `error.404.title` - 404 page title

## Available Hooks

| Hook                            | Returns                   | Use Case                         |
| ------------------------------- | ------------------------- | -------------------------------- |
| `useGlobalSettings()`           | `{ settings }`            | Access all global settings       |
| `useGlobalSettingsSelector(fn)` | Selected value            | Select specific data (optimized) |
| `useDefaultSeoMetadata()`       | SEO entry or null         | Access default SEO metadata      |
| `useMicrocopy()`                | `{ microcopy, getByKey }` | Access UI strings                |

## Contentful Content Types

| Content Type     | Purpose                                           |
| ---------------- | ------------------------------------------------- |
| `globalSettings` | Navigation, footer, default SEO, site-wide config |
| `microcopy`      | Key-value pairs with `key` and `value` fields     |

## Performance Notes

### Why useCallback and useMemo?

The provider uses `useCallback` and `useMemo` internally to ensure stable references:

```tsx
// Inside GlobalSettingsProvider
const getByKey = useCallback(
  (key: string, fallback?: string) => {
    const entry = microcopy.find((entry) => entry.fields.key === key);
    return entry?.fields.value ?? fallback;
  },
  [microcopy]
);

const microcopyValue = useMemo(() => ({ microcopy, getByKey }), [microcopy, getByKey]);
```

This prevents unnecessary re-renders in consuming components when the parent re-renders but the actual data hasn't changed.

### Best Practices

1. **Use selectors when possible**: They minimize re-renders

2. **Wrap selectors in useCallback**: Prevents creating new function references

3. **Provide fallbacks for microcopy**: Prevents empty UI

4. **Don't destructure settings deeply in the component body**:

   ```tsx
   // Less optimal - re-renders when any settings change
   const { settings } = useGlobalSettings();
   const nav = settings?.fields.navigation;

   // Better - only re-renders when navigation changes
   const nav = useGlobalSettingsSelector(
     useCallback((s) => s?.fields.navigation, [])
   );
   ```

## Common Pitfalls

### Using Hooks Outside Provider

Both hooks throw an error if used outside the provider:

```tsx
// This will crash if GlobalSettingsProvider is not an ancestor
const { settings } = useGlobalSettings();
// Error: useGlobalSettings must be used within GlobalSettingsProvider
```

Make sure the provider wraps your component tree in the layout.

### Missing Fallbacks

```tsx
// May render undefined or empty
<button>{getByKey("button.label")}</button>

// Always renders something
<button>{getByKey("button.label", "Click me")}</button>
```

### Stale Selector Functions

```tsx
// Wrong - creates new function on every render
const value = useGlobalSettingsSelector((s) => s?.fields.title);

// Right - stable function reference
const value = useGlobalSettingsSelector(
  useCallback((s) => s?.fields.title, [])
);
```

## Next Steps

- [Image Handling](./image-handling.md) - Work with Contentful images
- [Component Overview](../components/overview.md) - Understand the component system
