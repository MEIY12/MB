# Contributing & Code Style

Guidelines for writing code that fits this codebase. Consistency matters here because the project is a learning reference — every file should look like every other file.

---

## File structure

Every TypeScript/TSX file follows this order:

1. **File header** — JSDoc block at the top
2. **Imports** — grouped by external / internal / relative
3. **Section dividers** — visual separators for related code blocks
4. **Exports with JSDoc** — functions, components, types

---

## 1. File header

Every file **must** start with a JSDoc block:

```typescript
/**
 * [Name] — Brief title
 *
 * [1–2 sentence description of what this file does and why it exists]
 */
```

Examples by file type:

**Page routes:**

```typescript
/**
 * Blog Post Route
 *
 * Renders a blog post entry by slug.
 *
 * Route: /[locale]/blog/[slug]
 */
```

**API routes:**

```typescript
/**
 * Enable Draft Mode API
 *
 * Enables Next.js draft mode for previewing unpublished Contentful content.
 *
 * Route: GET /api/enable-draft?secret=...&slug=...&timeline=...
 */
```

**Components:**

```typescript
/**
 * Blog Post Simple Card Component
 *
 * Renders a blog post as a compact card with image, title, and date.
 * Used in listing pages and related content sections.
 */
```

**Library/utility files:**

```typescript
/**
 * Contentful Queries
 *
 * Functions for fetching content from Contentful.
 * Includes support for localization and preview mode.
 */
```

**Large utility files (10+ exports) — add a Table of Contents:**

```typescript
/**
 * General Utilities
 *
 * Shared helper functions used throughout the application.
 *
 * =============================================================================
 * TABLE OF CONTENTS
 * =============================================================================
 *
 * 1. SLUG UTILITIES
 *    - slugify()                    Convert text to URL-safe slug
 *    - createSlugger()              Unique-slug generator for heading IDs
 *
 * 2. URL UTILITIES
 *    - buildQueryString()           Build filter/pagination query strings
 *
 * =============================================================================
 */
```

Keep the TOC updated when adding or removing exports — it's the discovery mechanism for large files.

**Barrel/index files:**

```typescript
/**
 * Contentful Public API
 *
 * Single import path for app routes and components.
 */

export { getContentBySlug } from "./queries";
export type { ContentfulEntry } from "./types";
```

---

## 2. Section dividers

Use visual dividers to group related code. Scan-ability matters more than brevity here:

```typescript
// =============================================================================
// Types
// =============================================================================

// =============================================================================
// Component
// =============================================================================

// =============================================================================
// Helpers
// =============================================================================
```

Common section names: `Types`, `Component`, `Components`, `Helpers`, `Utility Functions`, `Configuration`, `Route Handler`, `Client Factory`.

---

## 3. Function and component JSDoc

All exported functions and components need JSDoc above them.

**Simple (most functions):**

```typescript
/**
 * Brief description of what this does.
 */
export function myFunction() {}
```

**With example (commonly used APIs):**

````typescript
/**
 * Creates a Contentful client configured for the current environment.
 *
 * @example
 * ```ts
 * const client = getClient();      // Published content
 * const client = getClient(true);  // Draft content
 * ```
 */
export function getClient(preview = false) {}
````

---

## 4. Numbered steps for procedural code

Route handlers and API routes use numbered inline comments to narrate the logic flow:

```typescript
export default async function BlogPostRoute({ params }) {
  // 1. Extract route params
  const { locale, slug } = await params;

  // 2. Check if we're in preview mode
  const { isEnabled: isPreview } = await draftMode();

  // 3. Fetch content
  const data = await getContentBySlug("blogPost", slug, locale, isPreview);
}
```

---

## 5. Inline comments

Use sparingly — only for non-obvious logic, hidden constraints, or SDK workarounds:

```typescript
// Contentful SDK types don't support dynamic order field names; the API accepts them
order: asOrderParam(orderBy),
```

---

## What NOT to do

- Don't comment obvious code (`// increment counter` above `i++`)
- Don't re-state the function name in prose
- Don't use `/* */` block comments for single-line comments

---

## Quick reference

| File type             | Header | Sections | JSDoc exports | Numbered steps | TOC |
| --------------------- | ------ | -------- | ------------- | -------------- | --- |
| Page route            | ✅     | ✅       | ✅            | ✅             | —   |
| API route             | ✅     | ✅       | Optional      | ✅             | —   |
| Component             | ✅     | ✅       | ✅            | —              | —   |
| Library (small)       | ✅     | ✅       | ✅            | —              | —   |
| Library (10+ exports) | ✅     | ✅       | ✅            | —              | ✅  |
| Index / barrel        | ✅     | —        | —             | —              | —   |
| Config                | ✅     | Optional | ✅            | —              | —   |
