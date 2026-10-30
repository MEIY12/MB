---
name: extract-page
description: Extracts images, theme (colors, fonts), section structure and site chrome from a URL with headless Chromium into .xerox/<host>/<slug>/extract.json. First step of xerox-page; also usable alone. Triggers on "extract this page", "scrape the theme from <url>", "what fonts does <url> use".
---

# Extract Page

Deterministic first step of `xerox-page`. Opens the URL at 1440px, scrolls to trigger lazy images, and writes one JSON file. No Contentful access.

## Output (`.xerox/<host>/<slug>/extract.json`)

- `images[]` — each tagged `content`, `logo` or `skipped` (with `reason`: tracking pixel, tiny svg icon, icon-sized, tracking host, hidden chrome/mega-menu, …). Only `content` and `logo` get imported. SVG logos are kept (only SVGs under 16px are skipped); hidden images outside the header/footer are kept because they are usually inactive tab/accordion slides. Entries with `source: "raster"` are screenshots of Lottie/canvas/inline-SVG art (`rasters/*.png`, `file:` src).
- `theme` — computed body/h1/h2/link/button styles, most-used background and text colors, font families, loaded font faces.
- `sections[]` — top-level blocks of `<main>` with headings, text, links, image count, background.
- `interactive[]` — every `[role=tab]` and `button[aria-expanded]` in `<main>` is clicked and its panel text recorded (`kind`, `label`, `y`, `panelText`), so copy hidden behind tabs/accordions can be reproduced verbatim.
- `chrome` — header/nav and footer links.
- `meta` — title, description, og tags, lang, page height.
- `hasDarkMode` — true if `prefers-color-scheme: dark` changes the body background.

## Prerequisites

`bun install` and a one-time `bunx playwright install chromium`.

## Usage

```
bun run .claude/skills/extract-page/extract-page.ts <url> [outDir]
```

Read the printed skipped-image count; review `images[]` skips if something important is missing.
