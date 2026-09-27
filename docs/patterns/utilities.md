# Utility Functions

This project includes utility files with helper functions used throughout the codebase. Each function is documented with JSDoc comments and examples in the source files.

## Utility Files

| File                      | Purpose                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `lib/utils.ts`            | General utilities (styling, dates, slugs, text formatting)           |
| `lib/contentful/utils.ts` | Contentful-specific utilities (import via `@/lib/contentful` barrel) |
| `lib/color.ts`            | Color utilities (WCAG contrast, theme detection)                     |

## Most Common: `cn()`

The `cn()` function is used throughout the codebase for combining Tailwind classes. It merges classes with conflict resolution:

```typescript
import { cn } from "@/lib/utils";

// Later classes win on conflicts
cn("px-2 py-1", "px-4");
// => "py-1 px-4"

// Conditional classes
cn("text-red-500", isActive && "text-blue-500");

// With className prop for component overrides
function Card({ className }) {
  return <div className={cn("rounded-lg p-4", className)} />;
}
```

For simple truthy-conditional class joins that don't need Tailwind's conflict resolution (e.g. no risk of two values setting the same property), `cx()` is a lighter-weight alternative — a small stand-in for `clsx` with no dependency:

```typescript
import { cx } from "@/lib/utils";

cx("desktopOnly", isActive && "active", className);
```

Prefer `cn()` whenever a component accepts a `className` prop that should be able to override its own base classes; reach for `cx()` only when you know there's no conflict to resolve.

## Key Contentful Utilities

A few functions you'll encounter frequently:

### `isContentfulEntry()`

Type guard to check if a reference is a resolved entry (not an unresolved link):

```typescript
import { isContentfulEntry } from "@/lib/contentful";

if (isContentfulEntry(reference)) {
  // Safe to access reference.fields
}
```

### `buildUrlFromEntry()`

Builds a URL path from any entry, handling content type prefixes and parent chains:

```typescript
import { buildUrlFromEntry } from "@/lib/contentful";

buildUrlFromEntry(blogPost); // => "/blog/my-post"
buildUrlFromEntry(uniquePage); // => "/products/featured"
```

## Finding What You Need

Both utility files have a **Table of Contents** at the top listing all available functions. Open the file and check the TOC to find what you need:

```typescript
// lib/utils.ts - Table of Contents
// 1. SLUG UTILITIES        - createSlugger()
// 2. CLASS NAME UTILITIES  - cx()
// 3. URL UTILITIES         - buildQueryString()
// 4. TEXT FORMATTING       - stripQuotes()
// 5. DATE FORMATTING       - formatPublishDate(), formatEventDateTime()
// ...
```

```typescript
// lib/contentful/utils.ts - Table of Contents
// 1. ENTRY TYPE HELPERS    - isContentfulEntry(), getContentType()
// 2. URL RESOLUTION        - buildUrlFromEntry(), resolveLinkUrl()
// 3. NAVIGATION HELPERS    - getNavChildren(), hasNavChildren()
// 4. ASSET EXTRACTION      - extractAssetData()
// 5. PARENT CHAIN HELPERS  - buildPathFromParentChain()
// ...
```

## Next Steps

- [Styling](./styling.md) - More on the `cn()` function and color utilities
- [Component Overview](../components/overview.md) - How components use these utilities
