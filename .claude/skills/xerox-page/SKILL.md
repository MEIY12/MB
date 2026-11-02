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
2. **Look at the source** (see [Working efficiently](#working-efficiently)) before planning: the extract's text doesn't show card shapes, alignment, or which sections are really one component.
3. **Global look** (design-system pass): spacing, heading scale, buttons, container. This moved the diff more than anything else.
4. **Map every section to an existing content type, then write the plan** and execute it: layouts/components and model changes decided in one pass. The type mapping comes first because it decides what the model changes are.
5. **Build one section end to end**, compare it with `section-offsets.ts`, and fix the pattern before batching the rest. A wrong assumption (padding, heading size, card shape) then costs one section, not twenty.
6. **Details last:** pills, icons, nav search, small alignments.

## Rules of the road

- **Use the existing content type that models the thing, even when its required fields have no source data.** A `caseStudy` card, a `blogPost` for an article/report/ebook, an `organization` for a company logo, a `quote` (+ `person`, `organization`) for a testimonial, a `factoid` for a stat. Stub the required fields and mark the entry (see [Stubs](#stubs)); the pages those cards link to may stay unbuilt. `callToAction` is for promos with a button, not a catch-all. Full mapping table, per-type required fields and a worked example: `docs/contentful/choosing-content-types.md` — read it before the plan.
- **Reuse before adding.** In order: existing type + existing layout → existing type + new/restyled layout → new _content_ field on the existing type → `callToAction` (only for a real promo) → a new type (stop point 2). Before adding a field to any type, check whether another type already has it (`caseStudy.metrics`, `organization.logo`, `quote.attribution`, `blogPost.teaser`) and link to that type. Adding `logo`/`metrics`/`eyebrow` to `callToAction` so it can imitate another type is the failure mode this rule exists for.
- **Match the source; the components are a starting pattern, not a constraint.** If a section can't be reproduced with the stock components, rewrite or extend them (new collection layout + matching item `layoutType`, restyled shared components) — on the content type that models the thing. Don't contort the content to fit — approximating with the wrong component is how a 5,000px height gap happens.
- **No presentation fields on content types** (colors, alignment, spacing, sizes) unless the user asks for one. Only `banner` and `collection` already carry presentation fields (e.g. `collection.layout`); extend those. Use existing fields for per-item variation (`mediaWrapper.accentColor`, CTA `theme`). Content fields are fine to add (e.g. `eyebrow`, `icon`, `tabLabel`) once the reuse-before-adding check above says no other type has them.
- **Content model changes go through the Contentful MCP, directly on the space.** Never edit `setup/content-setup.json` (it only seeds new spaces via the setup skill) and don't hand-roll CMA calls for model changes. Gotchas: `get_content_type` first; `update_content_type` **replaces the whole `fields` array** (omitting a field deletes it — send every existing field plus the new one); publish afterwards with `publish_content_type`. Then `bun run generate:types`, keep only the types you changed and revert the rest (`git checkout -- types/…`), since the generator reformats everything.
- **Entry `internalName` is unique per content type.** Suffix with a key (`… [p1]`) whenever two entries could share a label.
- **Never measure against `next dev`.** It never goes network-idle, hot-reloads mid-capture and can self-reload in a loop. Use `bash .claude/skills/xerox-page/serve.sh [path] [--no-build]`: it kills whatever holds :3000 (a stale `next-server` silently swallows `next start`), builds, starts the production server, waits for a 200 and prints one line (it prints the build error and exits 1 otherwise). compare-page warns if it sees a dev server.

## Stop points (always ask, then continue)

1. The URL isn't clearly one content type (page vs blog post vs event vs case study …).
2. A section needs a **new content type** (new fields on existing types and new layouts are yours to decide and log; a whole new type is the user's call). A type that exists but has required fields you can't fill is **not** this stop point: stub it.
3. `apply-theme` exits 2 (no exact Google Font) — propose the closest font with reasoning, confirm.
4. The diff stalls: no improvement in mismatch % over 3 consecutive iterations.
5. Anything that would overwrite or delete an existing entry/asset (same slug, same internalName).

Everything else: decide, and append one line to `.xerox/<host>/<slug>/decisions.md` (what and why, incl. every `--mask` used).

## Steps

### 0. Preconditions

- `.env` has Contentful credentials; Chromium installed (`bunx playwright install chromium`); a **production** server on :3000 via `bash .claude/skills/xerox-page/serve.sh` (see Rules of the road). Rebuild after every component change (`serve.sh`); content changes need no rebuild (`serve.sh --no-build` or nothing).
- Read `AGENTS.md` and `docs/components/` before building — rendering rules (`ComponentResolver`, inspector tagging, `buildUrlFromEntry`, `Link` from `@/components/ui/link`) apply to anything new.

### 1. Extract

`bun run .claude/skills/extract-page/extract-page.ts <url>` → `.xerox/<host>/<slug>/extract.json`. Skim `sections`, `images` skips, `hasDarkMode`. Two things the extractor captures that plain text scraping misses: `images[].source === "raster"` (Lottie/canvas/inline-SVG art screenshotted to `rasters/*.png`; import-assets uploads them) and `interactive[]` (the text behind every tab and accordion row, found by clicking — use it verbatim instead of guessing hidden copy).

### 2. Pick the content types (stop point 1 if unsure)

**The page.** Match the URL to a registered type in `components/rendering/content-type-ids.ts` — `uniquePage` for general pages, `blogPost`, `event`, `caseStudy`, `location`, `person`, `supportArticle`, … Check `lib/contentful/config.ts` `CONTENT_TYPES` for route prefixes. If the user said which, use it.

**Every section.** Decide the content type for each repeated thing on the page using the table in `docs/contentful/choosing-content-types.md` (source pattern → type → layouts that fit). Do it as a table in the plan (6b), not ad hoc while building entries. Anything you map to `callToAction` needs a one-line reason that it is a promo with a button.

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

**6b. Plan (write it, then execute it; no approval needed).** Write `.xerox/<host>/<slug>/plan.md`: a table with one row per `sections[]` entry — source y/h, what it is, the **content type** (from step 2), the component/layout that renders it, and a "needs" column (`new collection layout`, `new item layoutType`, `new field` [say which existing type you checked first], `stubs: <type>`, `new type` ⇒ stop point 2, `none`). Collect all needs first so the model/component work happens in one pass, and so every model change can go out in a single MCP round per type.

**6c. Model + components.** Execute the plan: no model, component or entry work that isn't a row in `plan.md`. If the build uncovers something the plan missed, update the plan row first, then do it. Apply the plan's model changes via MCP (Rules of the road), then build the layouts/variants (registry steps and inspector tagging from `AGENTS.md`).

**6d. Entries.** Build **one** section first (the most structurally different one), run compare + section-offsets, adjust the shared pattern, then do the rest.

- Use the content type from the plan, not a look-alike (`caseStudy` cards, `blogPost` articles, `organization` logos, `quote` testimonials, `factoid` stats). Required fields with no source data are stubbed, not a reason to switch types — see [Stubs](#stubs).
- Create entries with the Contentful MCP (`create_entry`, `publish_entry`) for a handful, but for a whole page write one script in `.xerox/<host>/<slug>/` that holds the data and upserts every entry with deterministic IDs (`xh-…`). Import the shared helpers from `.claude/skills/xerox-page/lib/cma.ts` instead of rewriting them: `loadXerox(import.meta.dir)` (gives `mw(section, n)`, the mediaWrapper id of the nth image in a source section, plus `rasterMw()`), `upsertEntry(id, type, fields, { tags })`, `patchEntry`, `ref`/`refs`, `doc(...paragraphs)`, `setAccent`, `localImage`, `ensureTag`. It is idempotent, so a failed run is just re-run, and it avoids hundreds of tool calls that each echo a full entry. Text is copied **verbatim**. Entry `internalName` = `Xerox: <slug> – <section>`. Publish everything — compare-page sees the non-draft site. MCP `publish_entry` with several IDs can report failure and publish nothing: publish one ID per call (or use the script).
- **Check field limits as you go** (numbers are from the seed model; the live space can differ, and publish returns a 422 naming the field). Every `Symbol` caps at 255 characters. Notable caps: `uniquePage.content` 15; `collection.items` 10, `.heading` 80, `.introduction` 300; `quote.quote` 200 (a long testimonial doesn't fit); `caseStudy.metrics` 2, `.customer` 1, `.challenge`/`.outcome` 500; `blogPost.teaser` 200; `callToAction.body` and `banner.body` 500, their `link` 2; `factoid.unit` 5; `seo.ogDescription` 200; `navigationItem.children` 5; `globalSettings` primary/secondary/footer/mobile navigation 5, legal 9, announcement 2. Full table: `docs/contentful/choosing-content-types.md`. Text is copied verbatim, so when it doesn't fit, raise the cap (a logged model change on the existing type) rather than truncating or switching types.
- Set the page `slug` to match the source path so local URL ≈ source URL.

#### Stubs

When the right type has required fields the source doesn't show, create the entry anyway:

- Copy visible source text verbatim; otherwise a neutral `Stub: not captured from the source page.` Never invent claims, quotes, dates or numbers. Required enums: first allowed option. Dates: the run date. `slug`: the last segment of the URL the card links to, so `buildUrlFromEntry` matches the source path.
- Tag every stub entry `xerox-stub` (create the tag once with `create_tag`).
- Add a `## Stubs` section to `decisions.md`: type, entry ID, which required fields are placeholders, and the route it links to (and whether that route renders yet).
- Don't build the destination pages unless asked. A card that links to a 404 is expected; say so in the report.

Per-type required fields and placeholder values are in `docs/contentful/choosing-content-types.md`. Run `get_content_type` before the first entry of a type: the live space can differ from the generated types.

### 7. Compare and iterate

```
bun run .claude/skills/compare-page/compare-page.ts <url> /<locale>/<path> .xerox/<host>/<slug>/compare [--mask-chrome] [--mask ".carousel"]
```

After each run, also run `bun run .claude/skills/compare-page/section-offsets.ts /<locale>/<path> .xerox/<host>/<slug>` — it prints every source section's y/height next to the local one with Δy/Δh, which is the number you actually fix (the diff % mostly measures cumulative offset). To look at a section, cut a side-by-side instead of opening whole-page images: `bun run .claude/skills/compare-page/strips.ts .xerox/<host>/<slug>/compare --y0 <sourceY> --y1 <sourceY+h> --local-offset <Δy>` writes source | local for that range and prints the path to Read (`--side` does the whole page in bands; `--viewport 390` for mobile). Open `diff.png` only when hunting a specific band. Fix in this order — **height delta first** (wrong stacking/spacing/missing section), then the worst bands, then typography (font, weight, size, line-height), then color. Re-run after each fix. Add `--mask` only for regions that can never match (carousels, tickers, live widgets) and log each one. Stop when the finish line is met on both viewports (1440 and 390) — see Finish line — or at a stall (stop point 4).

### Working efficiently

Where the first full run (contentful.com home, 19 sections) spent the most time and tokens, and what to do instead:

- **Look before you plan.** Run `compare-page` once after the theme step (the local route can be empty; you only need `compare/1440/source.png`), then `bun run .claude/skills/compare-page/strips.ts .xerox/<host>/<slug>/compare` to cut the source into ~1,500px bands and view them with Read. The first run planned from text, then found real layouts in screenshots and changed the model in several rounds. View the source first so model changes land in one batch.
- **One model round per type.** `update_content_type` re-sends and echoes the entire type each time (the `collection` type went out about seven times). Collect every field, layout value and limit change for a type from the plan and apply them together.
- **Script the entries** (6d), and format with `bunx prettier --write` _before_ scripted find-and-replace edits; prettier rewraps strings and breaks the match. If a type-check hook fires after every edit (older global setups do; the current one runs once when you stop), apply the dependency first (types → registry types → component → config) or expect transient errors.
- **Compare the right thing.** Content-only changes need no rebuild; code changes need `bun run build` (about a minute). Batch several fixes per rebuild (`serve.sh` is the one-line way). Use `strips.ts` for the source | local view of the band you're fixing instead of viewing whole-page images repeatedly. Use `next dev` to eyeball a style tweak if you like, but only trust numbers from the production server.
- **Fan out only after the pattern is proven.** Once one section is verified end to end, sections are independent. If the user asks for a workflow/subagents, give each section its own component file and data block, and keep edits to shared files (`collection.tsx`, the registry, `section-theme.ts`) with one owner.
- **Mobile is its own pass.** Check 390 after desktop heights are close. Typical misses: media ordering (text first on phones), 2-column grids that collapse to 1, section padding that doesn't scale down.

### Known limits

The raster and interactive extraction (Lottie/canvas screenshots, click-through of tabs and accordions) have only been exercised on contentful.com. On a new site, check `rasters/` and `interactive[]` in `extract.json` before relying on them, and note any miss in `decisions.md` so the extractor can be improved.

### 8. Report

Final mismatch % per viewport, masks used, skipped images, content created (IDs), **stubs and the unbuilt pages they link to**, and anything approximated. Say if any section uses `callToAction` and why it is a real promo. Don't commit — suggest a commit message and let the user do it.
