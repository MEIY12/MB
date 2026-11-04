# project-kernel Documentation

Welcome to the project-kernel documentation. This is a seed codebase Solutions Engineers fork to build Contentful + Next.js + TypeScript demos for prospects — the docs here explain the established core so you (or an AI agent working on your behalf) can extend it confidently.

## What's Already Built

The core of this codebase provides:

- Contentful connected to a Next.js app, with type-safe content fetching from generated TypeScript types
- An always-fresh fetch model with request-time deduplication
- A flexible component system that renders Contentful entries dynamically
- Common patterns for global settings, images, SEO, localization, preview, and more

Start a new demo by extending these patterns rather than replacing them — see [AGENTS.md](../AGENTS.md) for the anti-patterns to avoid.

## Documentation Overview

### Contentful Integration

Learn how Contentful is connected, how data is fetched, and how caching works in this project.

| Document                                                          | Description                                                              |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Overview](./contentful/overview.md)                              | Client setup, env vars, and data flow                                    |
| [Caching](./contentful/caching.md)                                | Always-fresh default, dedup within a page load, and production options   |
| [Content Types](./contentful/content-types.md)                    | Understanding generated TypeScript types                                 |
| [Choosing a Content Type](./contentful/choosing-content-types.md) | Which type models what, required-field stubs, `callToAction` vs the rest |
| [Queries](./contentful/queries.md)                                | Fetching data from Contentful                                            |
| [Content Preview](./contentful/content-preview.md)                | Configuring Contentful preview URLs and draft mode                       |

### Component Architecture

Understand how components are structured and how they render Contentful content.

| Document                                               | Description                                            |
| ------------------------------------------------------ | ------------------------------------------------------ |
| [Overview](./components/overview.md)                   | Component organization and the rendering system        |
| [Adding Components](./components/adding-components.md) | Full loop: Contentful → types → component → route      |
| [Card Patterns](./components/card-patterns.md)         | generic / card / hero / editorial / page layout ladder |
| [Layout System](./components/layouts.md)               | Render collections with LayoutResolver                 |

### Patterns

Common patterns and utilities used throughout the codebase.

| Document                                                 | Description                                         |
| -------------------------------------------------------- | --------------------------------------------------- |
| [Global Settings](./patterns/global-settings.md)         | App-wide configuration and microcopy                |
| [Image Handling](./patterns/image-handling.md)           | Contentful image optimization                       |
| [SEO](./patterns/seo.md)                                 | SEO metadata and fallback system                    |
| [Locales and Routing](./patterns/locales-and-routing.md) | Internationalization and URL structure              |
| [Utilities](./patterns/utilities.md)                     | Helper functions for styling, dates, URLs, and more |
| [Styling](./patterns/styling.md)                         | Design tokens and CSS Modules customization         |
| [Optimization](./patterns/optimization.md)               | Personalization + analytics via ComponentResolver   |
| [PIM Data](./patterns/pim-data.md)                       | Products: PIM owns facts, Contentful enhances       |

## Recommended Reading Order

If you're starting a new demo from this seed, we recommend reading in this order:

1. **[AGENTS.md](../AGENTS.md)** — Start here: architecture overview, key patterns, anti-patterns, and a full request trace
2. **[Contentful Overview](./contentful/overview.md)** — How we connect to Contentful and how data flows
3. **[Caching](./contentful/caching.md)** — Always-fresh default, dedup within a page load, and caching options for production
4. **[Content Types](./contentful/content-types.md)** — Learn about the type system
5. **[Component Overview](./components/overview.md)** — See how components are organized
6. **[Queries](./contentful/queries.md)** — Dive into data fetching patterns
7. **[Locales and Routing](./patterns/locales-and-routing.md)** — Understand the URL structure
8. **[Adding Components](./components/adding-components.md)** — Practice by adding a component

## Testing

This project **does not include an automated test suite**. That is intentional: as a seed project it prioritizes readable patterns that are fast to fork and reshape per-demo over test infrastructure that would need to be re-learned or discarded for each prospect's customizations.

**How to verify changes today**

- `bun run validate` — ESLint, TypeScript, and Prettier
- `bun run dev` — exercise routes against your Contentful space
- Content Preview — confirm draft mode and the `/api/enable-draft` flow (see [Content Preview](./contentful/content-preview.md))

**If you add tests later**

When you fork or extend the project, a small test suite can be worthwhile for logic that is easy to get wrong but cheap to assert in isolation:

- URL and parent-chain helpers (`buildUrlFromEntry`, `verifyParentChain`) used by catch-all routing
- Preview vs published error handling in query functions
- The `/api/enable-draft` contract (secret validation, required params, redirect URLs)

Prefer table-driven unit tests with minimal entry fixtures and descriptive test names so the suite reads like worked examples.

## Key Files Reference

Here's a quick reference to the most important files in the codebase:

### Contentful Integration

| File                             | Purpose                              |
| -------------------------------- | ------------------------------------ |
| `lib/contentful/client.ts`       | Contentful client configuration      |
| `lib/contentful/env.ts`          | Environment variable helpers         |
| `lib/contentful/queries.ts`      | Data fetching functions              |
| `lib/contentful/page-helpers.ts` | Metadata helpers for routes          |
| `lib/contentful/config.ts`       | Content type configuration           |
| `lib/contentful/seo.ts`          | SEO metadata building                |
| `lib/contentful/utils.ts`        | Contentful-specific helper functions |
| `types/contentful/`              | Generated TypeScript types           |

### Component System

| File                                          | Purpose                                 |
| --------------------------------------------- | --------------------------------------- |
| `components/rendering/configs/`               | Per content-type render mappings        |
| `components/rendering/content-type-ids.ts`    | Registered Contentful type ids (union)  |
| `components/rendering/component-registry.ts`  | Builds `componentRegistry` from configs |
| `components/rendering/component-resolver.tsx` | Dynamically renders Contentful entries  |
| `components/rendering/layout-registry.ts`     | Maps layout names to layout components  |
| `components/rendering/layout-resolver.tsx`    | Renders collections in layouts          |
| `components/global-settings/`                 | Global settings and microcopy providers |
| `components/optimization/`                    | Personalization + analytics providers   |

### Routing and Preview

| File                                | Purpose                                                       |
| ----------------------------------- | ------------------------------------------------------------- |
| `app/[locale]/layout.tsx`           | Locale layout (`force-dynamic`; settings + preview providers) |
| `app/[locale]/(site)/layout.tsx`    | Site chrome (nav, announcements, footer)                      |
| `app/[locale]/[[...slug]]/page.tsx` | Catch-all page route                                          |
| `app/api/enable-draft/route.ts`     | Contentful preview mode handler                               |
| `proxy.ts`                          | Locale detection and redirect middleware                      |

### Styling

| File                          | Purpose                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------- |
| `app/globals.css`             | Design tokens (OKLCH, Tailwind v4) + layout utilities + carousel constraints |
| `app/styles/theme-bridge.css` | Registers tokens with Tailwind's `@theme`                                    |
| `lib/color.ts`                | WCAG contrast utilities and background theme detection                       |
| `lib/utils.ts`                | General utilities (`cn()`, slugs, URLs, text, dates)                         |
| `components/ui/`              | Local Tailwind + Radix + CVA UI primitives                                   |

### AI Tooling & Contributing

| File                                                | Purpose                                                                 |
| --------------------------------------------------- | ----------------------------------------------------------------------- |
| `AGENTS.md`                                         | Canonical AI agent instructions — architecture, patterns, anti-patterns |
| [Contributing](./contributing.md)                   | Code style and commenting conventions                                   |
| [Contributing Upstream](./contributing-upstream.md) | Sending changes and content model updates back from a fork              |

## Getting Help

- Check the [Contentful Documentation](https://www.contentful.com/developers/docs/)
- Review the [Next.js Documentation](https://nextjs.org/docs)
- Look at existing components in `components/` for examples
