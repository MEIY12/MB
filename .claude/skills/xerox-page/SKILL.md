---
name: xerox-page
description: Recreates a live web page in this project from a URL — imports its images as Contentful assets wrapped in mediaWrapper entries, applies its colors and a close Google Font, builds the page in the right content type (rewriting components and adding collection layouts where the stock ones can't match the source), then loops on a pixel diff against localhost until it matches. Triggers on "xerox this page", "recreate <url>", "copy this page into the demo", "make localhost look like <url>".
---

# Xerox Page

Orchestrates `extract-page` → `import-assets` → `apply-theme` → (build entries) → `compare-page` in a loop. Scripts do everything deterministic; you (the agent) do the judgment: content type, section → component mapping, font choice, and fixing the diff.

Work in a `/goal` and **stop and ask the user** at the stop points below. Never guess past one.

## Finish line

The pixel % is the scoreboard, not the goal. If the exact font isn't on Google Fonts (or the page has animated art), the diff plateaus well above 2% (first run: ~13% with Nunito Sans standing in for Avenir Next). Say that up front and state the target in the plan: **every section within ~5% of its source height, no missing or approximated sections, and a visual match on review**, with the % as a trend line. Chase < 2% only when the font is exact.

## Order of work (by impact)

1. **Setup that makes numbers trustworthy:** production server, port cleared, full extract (rasters, interactive text, logos).
2. **Global look** (design-system pass): spacing, heading scale, buttons, container. This moved the diff more than anything else.
3. **Write the plan, then execute it:** new layouts/components and model changes, all decided in one pass.
4. **Build one section end to end**, compare it with `section-offsets.ts`, and fix the pattern before batching the rest. A wrong assumption (padding, heading size, card shape) then costs one section, not twenty.
5. **Details last:** pills, icons, nav search, small alignments.

## Rules of the road

- **Match the source; the components are a starting pattern, not a constraint.** If a section can't be reproduced with the stock components, rewrite or extend them (new collection layout + matching item `layoutType`, restyled shared components). Don't contort the content to fit — approximating with the wrong component is how a 5,000px height gap happens.
- **No presentation fields on content types** (colors, alignment, spacing, sizes) unless the user asks for one. Only `banner` and `collection` already carry presentation fields (e.g. `collection.layout`); extend those. Use existing fields for per-item variation (`mediaWrapper.accentColor`, CTA `theme`). Content fields are fine to add (e.g. `eyebrow`, `icon`, `tabLabel`).
- **Content model changes go through the Contentful MCP, directly on the space.** Never edit `setup/content-setup.json` (it only seeds new spaces via the setup skill) and don't hand-roll CMA calls for model changes. Gotchas: `get_content_type` first; `update_content_type` **replaces the whole `fields` array** (omitting a field deletes it — send every existing field plus the new one); publish afterwards with `publish_content_type`. Then `bun run generate:types`, keep only the types you changed and revert the rest (`git checkout -- types/…`), since the generator reformats everything.
- **Entry `internalName` is unique per content type.** Suffix with a key (`… [p1]`) whenever two entries could share a label.
- **Never measure against `next dev`.** It never goes network-idle, hot-reloads mid-capture and can self-reload in a loop. Kill whatever holds the port first (`lsof -ti :3000 | xargs kill` — a stale `next-server` will silently swallow `next start`), then `bun run build && bun run start`. compare-page warns if it sees a dev server.

## Stop points (always ask, then continue)

1. The URL isn't clearly one content type (page vs blog post vs event vs case study …).
2. A section needs a **new content type** (new fields on existing types and new layouts are yours to decide and log; a whole new type is the user's call).
3. `apply-theme` exits 2 (no exact Google Font) — propose the closest font with reasoning, confirm.
4. The diff stalls: no improvement in mismatch % over 3 consecutive iterations.
5. Anything that would overwrite or delete an existing entry/asset (same slug, same internalName).

Everything else: decide, and append one line to `.xerox/<host>/<slug>/decisions.md` (what and why, incl. every `--mask` used).

## Steps

### 0. Preconditions

- `.env` has Contentful credentials; Chromium installed (`bunx playwright install chromium`); a **production** server on :3000 (`bun run build && bun run start`, port cleared first — see Rules of the road). Rebuild after every component change; content changes need no rebuild.
- Read `AGENTS.md` and `docs/components/` before building — rendering rules (`ComponentResolver`, inspector tagging, `buildUrlFromEntry`, `Link` from `@/components/ui/link`) apply to anything new.

### 1. Extract

`bun run .claude/skills/extract-page/extract-page.ts <url>` → `.xerox/<host>/<slug>/extract.json`. Skim `sections`, `images` skips, `hasDarkMode`. Two things the extractor captures that plain text scraping misses: `images[].source === "raster"` (Lottie/canvas/inline-SVG art screenshotted to `rasters/*.png`; import-assets uploads them) and `interactive[]` (the text behind every tab and accordion row, found by clicking — use it verbatim instead of guessing hidden copy).

### 2. Pick the content type (stop point 1 if unsure)

Match the URL to a registered type in `components/rendering/content-type-ids.ts` — `uniquePage` for general pages, `blogPost`, `event`, `caseStudy`, `location`, `person`, `supportArticle`, … Check `lib/contentful/config.ts` `CONTENT_TYPES` for route prefixes. If the user said which, use it.

### 3. Site chrome (once per site)

Fetch `globalSettings` (via `getSettingsByName` or MCP `search_entries`). Compare `domain` to the source origin:

- **Match** → chrome already done. Use `--mask-chrome` in compare-page.
- **No match / kernel default** → first page: update `siteName`, `logo` (use the `kind: "logo"` mediaWrapper/asset from step 4), `domain`, and navigation/footer entries from `extract.chrome`. Then diff with chrome included.
- **`domain` is a different real site** → stop point 5.

### 4. Import images

`bun run .claude/skills/import-assets/import-assets.ts .xerox/<host>/<slug>` → `assets.json` maps each source URL to `assetId` / `mediaWrapperId`. Existing `xerox-*` items are reused, never overwritten. Report the skipped count to the user.

### 5. Apply theme

`bun run .claude/skills/apply-theme/apply-theme.ts .xerox/<host>/<slug> --dry-run`, review, then run for real. Light theme only — touch `.dark` only if the user asks or `hasDarkMode` is true. On exit 2, stop point 3. Check the printed LOW CONFIDENCE note and verify the primary color against the screenshot. **Font ceiling:** when the exact font isn't on Google Fonts, every line of text is a few pixels off, so the diff will plateau well above 2% (we saw ~13% with Nunito Sans standing in for Avenir Next). Tell the user this up front and judge progress by the section-offsets table, not only the %.

### 6. Design-system pass, then plan, then build

**6a. Design-system pass (before any entries).** Set the global look from measured numbers in `extract.json` (section rects, `theme.h1/h2/button`), not by eye: container max-width, vertical section padding (distance between a divider and the next heading is usually 120–160px), heading scale/weight/tracking, button shape/height/border, radius. Do it in the shared components/tokens (`section-theme.ts`, `collection-header.tsx`, `button.tsx`, `globals.css`) — spacing was the single biggest source of mismatch in the first run.

**6b. Plan (write it, then execute it; no approval needed).** Write `.xerox/<host>/<slug>/plan.md`: a table with one row per `sections[]` entry — source y/h, what it is, the component/layout that renders it, and a "needs" column (`new collection layout`, `new item layoutType`, `new field`, `new type` ⇒ stop point 2, `none`). Collect all needs first so the model/component work happens in one pass.

**6c. Model + components.** Execute the plan: no model, component or entry work that isn't a row in `plan.md`. If the build uncovers something the plan missed, update the plan row first, then do it. Apply the plan's model changes via MCP (Rules of the road), then build the layouts/variants (registry steps and inspector tagging from `AGENTS.md`).

**6d. Entries.** Build **one** section first (the most structurally different one), run compare + section-offsets, adjust the shared pattern, then do the rest.

- Prefer the content type that models the thing (`factoid` for stats, `quote` + `person` + `organization` for testimonials) over a look-alike.
- Create entries with the Contentful MCP (`create_entry`, `publish_entry`) or the CMA. Text is copied **verbatim**; images link to the `mediaWrapperId` from `assets.json`. Entry `internalName` = `Xerox: <slug> – <section>`. Publish everything — compare-page sees the non-draft site.
- Set the page `slug` to match the source path so local URL ≈ source URL.

### 7. Compare and iterate

```
bun run .claude/skills/compare-page/compare-page.ts <url> /<locale>/<path> .xerox/<host>/<slug>/compare [--mask-chrome] [--mask ".carousel"]
```

After each run, also run `bun run .claude/skills/compare-page/section-offsets.ts /<locale>/<path> .xerox/<host>/<slug>` — it prints every source section's y/height next to the local one with Δy/Δh, which is the number you actually fix (the diff % mostly measures cumulative offset). Open `diff.png` (and `source.png` / `local.png`) with Read. Fix in this order — **height delta first** (wrong stacking/spacing/missing section), then the worst bands, then typography (font, weight, size, line-height), then color. Re-run after each fix. Add `--mask` only for regions that can never match (carousels, tickers, live widgets) and log each one. Stop when the finish line is met on both viewports (1440 and 390) — see Finish line — or at a stall (stop point 4).

### Known limits

The raster and interactive extraction (Lottie/canvas screenshots, click-through of tabs and accordions) have only been exercised on contentful.com. On a new site, check `rasters/` and `interactive[]` in `extract.json` before relying on them, and note any miss in `decisions.md` so the extractor can be improved.

### 8. Report

Final mismatch % per viewport, masks used, skipped images, content created (IDs), and anything approximated. Don't commit — suggest a commit message and let the user do it.
