---
name: extract-page
description: Extracts images, theme (colors, fonts), section structure and site chrome from a URL with headless Chromium into .xerox/<host>/<slug>/extract.json. First step of xerox-page; also usable alone. Triggers on "extract this page", "scrape the theme from <url>", "what fonts does <url> use".
---

# Extract Page

Deterministic first step of `xerox-page`. Opens the URL at 1440px, scrolls to trigger lazy images, and writes one JSON file. No Contentful access.

## Output (`.xerox/<host>/<slug>/extract.json`)

- `images[]` — each tagged `content`, `logo` or `skipped` (with `reason`: tracking pixel, tiny svg icon, icon-sized, tracking host, hidden chrome/mega-menu, …). Only `content` and `logo` get imported. SVG logos are kept (only SVGs under 16px are skipped); hidden images outside the header/footer are kept because they are usually inactive tab/accordion slides. Entries with `source: "raster"` are screenshots of Lottie/canvas/inline-SVG art (`rasters/*.png`, `file:` src). `natural` is the intrinsic size (SVGs are authored at display size; rasters are usually 2x the `rect`). `fromPanel` marks images that only appeared after clicking a tab/row (lazy tab screenshots, per-row illustrations). The **array index** is what `x.mwAt(n)` / `x.assetAt(n)` use and is only stable for one extract: re-extract into a new `outDir`, not over a folder that scripts already index into.
- `theme` — computed body/h1/h2/link/button styles, most-used background and text colors, font families, loaded font faces.
- `sections[]` — top-level blocks of `<main>` with headings, text, links, image count, background, and `surfaces[]` (colored cards/panels/bands inside the section: exact `rgb()` color, radius, rect; use these instead of sampling screenshots).
- `sections[]` also carry **behaviour** that a screenshot cannot show, read from computed styles (nothing is scrolled or clicked). `behaviour[]` is the one-line summary per section; the detail is in:
  - `stickyStacks[]` / `sticky[]` — elements pinned with `position: sticky|fixed`. A stack (3+ siblings pinned in one parent) reports `count`, `firstTop`, `topStep`, `firstWidth`, `widthStep`, `heights`, `pitch` and `runway` (height left in the parent after the last pinned element: why a static render shows a big empty gap). Rebuild the mechanism, don't pad the spacing.
  - `gradients[]` — large (>=700x250) gradient backgrounds with the exact CSS string and rect; identical repeats (carousel overlays) collapse into `count`. A gradient taller than its section, or on a wrapper around several, is one backdrop shared by them.
  - `pageSurfaces[]` (top level) — wide (>=90% of the viewport), tall (>=400px) elements with a gradient or non-white fill, ancestors of several sections included and `::before`/`::after` checked; each row has `backgroundColor`/`backgroundImage`, rect, `count` and `spansSections` (indices into `sections[]`). A surface with 2+ `spansSections` is one shared backdrop (if the extractor merged everything into one section, `spansSections` has a single index: use the surface's rect to see which of your planned sections sit inside it): render those sections transparent inside one wrapper with that fill, and plan it as its own row.
  - `hiddenText[]` / `hiddenMedia` — text and media that have layout but are not painted (opacity 0 on them or an ancestor): scroll-reveal that a saved copy or a fresh load has not triggered. They are real content, not missing content.
  - `carousels[]` — rows of 3+ same-height items that spill outside a clipping ancestor: `total`, `visible`, `firstVisibleIndex`, `item` size, `gap`, `uniqueTexts` (loop clones make `total` > `uniqueTexts`). For transform-driven sliders `visible` can be 0; `note` says so.
  - `type[]` — measured font size, weight, line-height, colour, alignment, max-width and rect for each heading and paragraph (first 14).
  - `selected[]` — labels of the active tab / current item at capture time.
  - `surfaces[]` also carry `shadow` and `border`, and the cap is 24.
- `sections[].media[]` — `<video>`, `<audio>` and `<iframe>` elements (kind, src, poster, rect). A section with a video is a **video**, not an image: tell `xerox-page` so it can raise the content-type question before planning.
- `interactive[]` — every `[role=tab]` and `button[aria-expanded]` in `<main>` is clicked and its panel text recorded (`kind`, `label`, `y`, `panelText`, `panelImages`), so copy and pictures hidden behind tabs/accordions can be reproduced verbatim. Panel images are also merged into `images[]` (with `fromPanel`) so import-assets uploads them.
- `chrome` — header/nav and footer links.
- `meta` — title, description, og tags, lang, page height.
- `hasDarkMode` — true if `prefers-color-scheme: dark` changes the body background.

## Image contact sheet

`image-sheet.ts` renders numbered contact sheets of the content images so you can see which index is which (many logos and icons have no alt text):

```
bun run .claude/skills/extract-page/image-sheet.ts .xerox/<host>/<slug> [--all]
```

It writes `images-sheet-1.png`, `-2.png`, … (40 tiles each; index, alt, displayed size, natural size, and the tab label for panel images) and prints the paths to Read.

## Prerequisites

`bun install` and a one-time `bunx playwright install chromium`.

## Usage

```
bun run .claude/skills/extract-page/extract-page.ts <url> [outDir] [--root "<css selector>"]
```

`--root` names the element whose direct children are the page's sections. The default (`main`, else `body`, descending through single-child wrappers) can pick a layout shell or a page-wide wrapper; if `sections` looks like one giant block or dozens of fragments, re-run with `--root`. The load gate is `load` plus a bounded 8s wait for network idle, so pages with chat widgets or beacons no longer hang the run.

### Bot-blocked sites (exit 3)

If the site serves headless Chromium an "Access Denied" / challenge page (HTTP error, block phrases in the title or a short body, or an almost empty page), the script writes **nothing**, prints how to capture the page, and exits **3**. It never retries with spoofed headers or stealth tricks. The SE saves the page from their own browser with the SingleFile extension (backup: Chrome "Save Page As → Webpage, Complete") to `.xerox/<host>/<slug>/source.html`; re-running the same command picks it up. The script prints the numbered steps; the same list lives in `xerox-page/SKILL.md` → "Getting a saved copy (SingleFile)". Maintenance and "we're working on it" pages are treated as blocks too, and an extract with 4 or fewer sections and 3 or fewer images prints a thin-page WARNING: treat that as "not the real page" until the SE confirms. Or point at any file:

```
bun run .claude/skills/extract-page/extract-page.ts [<url>] --html <saved.html> [--url <original-url>]
```

`--url` names the original page (it drives `<host>/<slug>`, link resolution and the `globalSettings.domain` check); if omitted it is read from SingleFile's `url:` header comment. Scripts are gone from a saved copy, so tab/accordion panels are read statically via `aria-controls` (hidden panels stay in the DOM) instead of clicked, and `data:` images (also CSS backgrounds) are decoded to `rasters/data-N.*` as usual. `article-body.ts` takes the same `--html <file>`.

Read the printed skipped-image count; review `images[]` skips if something important is missing.

## Known gaps (check before trusting the JSON)

- **Shadow roots.** The extractor searches open shadow roots (the header of component-based sites such as `<hgf-c360nav>` lives in one), prints `Shadow roots searched: N`, and treats anything wholly inside the top 140px as header chrome (logo, nav links, dropdown triggers such as "Products", which are buttons without an href). `chrome.header` is best-effort and can include stray footer-adjacent links; `navPanels[]` lists links in the same roots, hidden ones included, ungrouped. **Closed** shadow roots and iframes are not searched. Read the WARNING lines the script prints (no logo, fewer than 3 header links, no `<header>`/`<nav>`): each means "probably missed", not "the page has none". Grep `source.html` for the brand name, alt text or a `logo` class before concluding anything is absent.
- Section `text` is capped at 8000 characters and panel text at 4000. If a section looks cut off, scrape the full `innerText` of that section with a one-off Playwright script instead of guessing.
- Carousels and marquees often embed logos and avatars as `data:image/...;base64` sources. The extractor decodes the unique ones to `rasters/data-N.{png,svg}` and lists them in `images[]` (`source: "data-uri"`). Marquees repeat their images and the same logo can appear in several colour variants, so match each file to a company or person by the **name next to it or the alt text** (never DOM order), open every file in the image sheet before importing, and re-capture by hand only inline `<svg>` art (that is what the raster step is for). Matching by position has saved logos under the wrong names.
- Cookie/consent banners and sticky headers appear in element and clip screenshots (hero art, video posters, logos). Hide them with a style tag (`[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i]{display:none!important}`) before capturing, and open every saved raster before importing it. Marquee logo strips repeat their images; save the unique ones from the `data:` URIs (the `alt` text names the company).
- Source pages can change height between loads (one site measured 12,288, 12,654 and 13,019px on different loads). Lazy images are the usual reason: scroll to the very bottom before measuring. Pick one capture as the baseline and measure against it (`compare-page/anchors.ts` does the scroll for you).

## Article body

For blog posts and guides, `article-body.ts <url> <out.json>` writes the article's structure as flat rows (headings, paragraphs with inline HTML, lists, tables, blockquotes, links, images, with y). Use it when section text from `extract-page.ts` is too flat or capped. Convert rows to rich text with `xerox-page/lib/richtext.ts`.
