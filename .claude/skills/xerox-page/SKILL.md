---
name: xerox-page
description: Recreates a live web page in this project from a URL — imports its images as Contentful assets wrapped in mediaWrapper entries, applies its colors and a close Google Font, builds the page in the right content type (rewriting components and adding collection layouts where the stock ones can't match the source), then loops on a pixel diff against localhost until it matches. Triggers on "xerox this page", "recreate <url>", "copy this page into the demo", "make localhost look like <url>".
---

# Xerox Page

Orchestrates `extract-page` → `import-assets` → `apply-theme` → (build entries) → `compare-page` in a loop. Scripts do everything deterministic; you (the agent) do the judgment: content type, section → component mapping, font choice, and fixing the diff.

Work in a `/goal`. Ask once up front (step 0), then run uninterrupted: **stop and ask only at the hard stops below**, and never guess past one. Everything else gets a default, a line in `decisions.md`, and a mention under "Decided for you" in the report.

## Finish line

The pixel % is the scoreboard, not the goal. If the exact font isn't on Google Fonts (or the page has animated art), the diff plateaus well above 2% (first run: ~13% with Nunito Sans standing in for Avenir Next). Say that up front and state the target in the plan: **every section within ~5% of its source height, no missing or approximated sections, and a visual match on review**, with the % as a trend line. Chase < 2% only when the font is exact.

## Order of work (by impact)

1. **Setup that makes numbers trustworthy:** production server, port cleared, full extract (rasters, interactive text, logos).
2. **Look at the source** (see [Working efficiently](#working-efficiently)) before planning: the extract's text doesn't show card shapes, alignment, or which sections are really one component.
3. **Global look** (design-system pass): spacing, heading scale, buttons, container. This moved the diff more than anything else.
4. **Map every section to an existing content type, then write the plan** and execute it: layouts/components and model changes decided in one pass. The type mapping comes first because it decides what the model changes are.
5. **Build one section end to end**, compare it with `compare-sections.ts`, and fix the pattern before batching the rest. A wrong assumption (padding, heading size, card shape) then costs one section, not twenty.
6. **Details last:** pills, icons, nav search, small alignments.

## Rules of the road

- **Use the existing content type that models the thing, even when the source shows only some of its fields.** A `caseStudy` card, a `blogPost` for an article/report/ebook, an `organization` for a company logo, a `quote` (+ `person`, `organization`) for a testimonial, a `factoid` for a stat. In the seed model almost nothing is required (only `title`/`slug` and a few others), so most entries are just sparse, not stubs; stub only when a required field has no source value (see [Stubs](#stubs)). The pages those cards link to may stay unbuilt. `callToAction` is for promos with a button, not a catch-all. Full mapping table and a worked example: `docs/contentful/choosing-content-types.md` — read it before the plan, and treat anything it says about the model as the **seed** (`setup/content-setup.json`); the connected space may have changed since (`model-snapshot.ts --diff`).
- **Reuse before adding.** In order: existing type + existing layout → existing type + new/restyled layout → new _content_ field on the existing type → `callToAction` (only for a real promo) → a new type (hard stop 1). Before adding a field to any type, check whether another type already has it (`caseStudy.metrics`, `organization.logo`, `quote.attribution`, `blogPost.teaser`) and link to that type. Adding `logo`/`metrics`/`eyebrow` to `callToAction` so it can imitate another type is the failure mode this rule exists for.
- **A `collection` groups entries or adds a heading/intro to them; a one-item collection is rare.** Put a lone entry straight in the page `content`. One item is OK only when the source shows a heading/intro the entry has no field for; log it in `decisions.md`. To restyle a single entry (e.g. a slim strip), add a layout variant to its type, never a wrapper collection. Rules: `docs/contentful/choosing-content-types.md` → "When a `collection` is right".
- **Match the source; the components are a starting pattern, not a constraint.** If a section can't be reproduced with the stock components, rewrite or extend them (new collection layout + matching item `layoutType`, restyled shared components) — on the content type that models the thing. Don't contort the content to fit — approximating with the wrong component is how a 5,000px height gap happens.
- **No presentation fields on content types** (colors, alignment, spacing, sizes) unless the user asks for one. Only `banner` and `collection` already carry presentation fields (e.g. `collection.layout`); extend those. Use existing fields for per-item variation: `mediaWrapper.accentColor` = a card/band surface color; `mediaWrapper.textOverlay` (Align left/center/right) = how an item's text is aligned (icon columns); a Contentful **tag** (`report`, `article`, …) = a category label (read it with `categoryFromTags`); `theme` on `callToAction`/`collection`/`banner` = surface; `collection.layout` = arrangement. Page `content` items render as `editorial`; for a different look on a single entry (e.g. a slim `callToAction` strip), add a layout variant to its type instead of wrapping it in a one-item `collection`. Content fields are fine to add (e.g. `eyebrow`, `icon`, `tabLabel`) once the reuse-before-adding check above says no other type has them.
- **Content model changes go through the Contentful MCP, directly on the space.** Never edit `setup/content-setup.json` (it only seeds new spaces via the setup skill) and don't hand-roll CMA calls for model changes. Procedure:
  1. `bun run .claude/skills/xerox-page/model-snapshot.ts --json <type>` prints the type's current `fields` array as one line of JSON, ready to edit; use it instead of `get_content_type` (whose full dump is thousands of tokens). `model-snapshot.ts --diff` lists everything the space already changed vs the seed.
  2. `update_content_type` **replaces the whole `fields` array** (the API rejects a partial send with "You need to omit a field before deleting it"; nothing changes). Send every existing field, defaults included, plus your edit. It saves a draft: check the echoed result, then `publish_content_type`.
  3. One round per type (each call echoes the entire type); collect all of a type's changes first.
  4. After a dropdown/enum change, run `bun run generate:types`, keep only the changed types (`git checkout -- types/…` for the rest), AND update every hand-written union that mirrors the dropdown (for `collection.layout`: `CollectionCmsLayout` in `components/collection/collection.tsx`, `CollectionLayoutType` + `layoutRegistry` in `components/rendering/layout-registry.ts`). The type-check stop hook fails otherwise.
  5. Log every change in `decisions.md`.
     The auto-mode permission classifier can block `update_content_type` ("Modify Shared Resources") even after the user said go. Ask for the permission up front in step 0 (rules for `update_content_type`/`publish_content_type`); if a call is denied, say what you were doing and wait; don't route around it with curl.
- **Entry `internalName` is unique per content type.** Suffix with a key (`… [p1]`) whenever two entries could share a label.
- **`getSettingsByName` matches `fields.siteName` against `DEFAULT_SETTINGS_NAME`** (`lib/contentful/config.ts`), not the entry's `internalName`. Make the settings entry's `siteName` equal that constant (or change the constant, which every consumer imports). Otherwise the nav and footer silently fall back to the page title.
- **One script owns each page's `content` list.** Entry scripts that create the page shell use `ensureEntry` (never `upsertEntry` with `content: []`: re-running it wipes the sections other scripts added); the section scripts append via `patchEntry`. `uniquePage.content` has no cap.
- **Global image indices are only stable for one `extract.json`.** Scripts that call `x.mwAt(n)` / `x.assetAt(n)` break if you re-run `extract-page` over the same folder (the list shifts). Extract once; to re-extract, write to a new folder (`extract-page.ts <url> <outDir>`) and re-map.
- **Shared components are shared with every demo.** A restyle of `button`, `accordion`, the carousel, `section-theme`, cards, nav or footer changes every fork's look. Prefer design tokens (`globals.css`: `--page-gap`, container width, radius) over editing component classes; when you must change behavior (e.g. drop carousel arrows), list it under **Shared-component changes** in the report so the user can review it.
- **Never measure against `next dev`.** It never goes network-idle, hot-reloads mid-capture and can self-reload in a loop. Use `bash .claude/skills/xerox-page/serve.sh [path] [--no-build]`: it kills whatever holds :3000 (a stale `next-server` silently swallows `next start`), builds, starts the production server, waits for a 200 and prints one line (it prints the build error and exits 1 otherwise). compare-page warns if it sees a dev server.

## Hard stops (ask, then continue)

Only for things that are costly or impossible to undo, or that need the user's judgment:

1. A section needs a **new content type** (new fields on existing types and new layouts are yours to decide and log; a whole new type is the user's call). A type that exists but has required fields you can't fill is **not** a stop: stub it.
2. Anything that would **overwrite or delete** an existing entry/asset, or `update_content_type` that **removes or retypes a field** on a type that already has entries. Adding fields, layouts, dropdown values or raising a limit is not a stop.
3. The diff stalls: no improvement in mismatch % over 3 consecutive iterations. First try one different approach yourself (another mask, a different `compare-sections` diagnosis); ask only if that also fails.

## Defaults (decide, don't ask)

| Situation | Default | Why it's safe |
| --- | --- | --- |
| URL isn't clearly one content type | Pick the closest registered type from `CONTENT_TYPES`, preferring `uniquePage` | Changing a page's type later is one re-point |
| `apply-theme` exits 2 (no exact Google Font) | Use the closest font it proposes, note the expected diff plateau | Font is two lines in `layout.tsx` / `theme-bridge.css` |
| Same slug or `internalName` already exists | Create a new entry with a suffixed key (`-xerox`, `[p1]`); never touch the existing one | Nothing is overwritten |
| `globalSettings.domain` is a different real site | Leave `globalSettings` alone, keep chrome in the diff, say so in the report | Nothing is overwritten |

Everything else: decide, and append one line to `.xerox/<host>/<slug>/decisions.md` (what and why, incl. every `--mask` used and every default above you took).

## Steps

### 0. Preconditions

- `.env` has Contentful credentials; Chromium installed (`bunx playwright install chromium`); a **production** server on :3000 via `bash .claude/skills/xerox-page/serve.sh` (see Rules of the road). Rebuild after every component change (`serve.sh`); content changes need no rebuild (`serve.sh --no-build` or nothing).
- Run `bun run .claude/skills/xerox-page/model-snapshot.ts --diff` to see how the connected space differs from the seed model.
- **Ask everything in one `AskUserQuestion` now, then don't interrupt again** (skip any the user already answered): (1) permission for `update_content_type` / `publish_content_type` so the first model change doesn't stall the build (see the model procedure above); (2) the locale and target path if not given; (3) whether the URL is a page or another content type, only if it is not obvious from the URL.
- Read `AGENTS.md` and `docs/components/` before building — rendering rules (`ComponentResolver`, inspector tagging, `buildUrlFromEntry`, `Link` from `@/components/ui/link`) apply to anything new.

### 1. Extract

`bun run .claude/skills/extract-page/extract-page.ts <url>` → `.xerox/<host>/<slug>/extract.json`. Skim `sections`, `images` skips, `hasDarkMode`. Two things the extractor captures that plain text scraping misses: `images[].source === "raster"` (Lottie/canvas/inline-SVG art screenshotted to `rasters/*.png`; import-assets uploads them) and `interactive[]` (the text behind every tab and accordion row, found by clicking — use it verbatim instead of guessing hidden copy). Also: `interactive[].panelImages` and `images[].fromPanel` (images revealed by each click, e.g. one screenshot per tab; they are added to `images[]` so import-assets uploads them), `images[].natural` (intrinsic size: SVGs are authored at display size, rasters are usually 2x), and `sections[].surfaces` (colored cards/bands with exact `rgb()` and radius: use these instead of sampling screenshots). Then run `bun run .claude/skills/extract-page/image-sheet.ts .xerox/<host>/<slug>` and Read the `images-sheet-*.png` files: numbered tiles show which image is which (the number is what `mwAt(n)` takes).

### 2. Pick the content types (use the default if unsure)

**The page.** Match the URL to a registered type in `components/rendering/content-type-ids.ts` — `uniquePage` for general pages, `blogPost`, `event`, `caseStudy`, `location`, `person`, `supportArticle`, … Check `lib/contentful/config.ts` `CONTENT_TYPES` for route prefixes. If the user said which, use it.

**Every section.** Decide the content type for each repeated thing on the page using the table in `docs/contentful/choosing-content-types.md` (source pattern → type → layouts that fit). Do it as a table in the plan (6b), not ad hoc while building entries. Anything you map to `callToAction` needs a one-line reason that it is a promo with a button.

### 3. Site chrome (once per site)

Fetch `globalSettings` (via `getSettingsByName` or MCP `search_entries`). Compare `domain` to the source origin:

- **Match** → chrome already done. Use `--mask-chrome` in compare-page.
- **No match / kernel default** → first page: update `siteName` (must equal `DEFAULT_SETTINGS_NAME`, see Rules of the road), `logo` (use the `kind: "logo"` mediaWrapper/asset from step 4), `domain`, and navigation/footer entries from `extract.chrome`. Note the live caps (`primaryNavigation` 5, `navigationItem.children` 5) before counting nav items. Then diff with chrome included.
- **`domain` is a different real site** → take the default in the table above.

### 4. Import images

`bun run .claude/skills/import-assets/import-assets.ts .xerox/<host>/<slug>` → `assets.json` maps each source URL to `assetId` / `mediaWrapperId`. Existing `xerox-*` items are reused, never overwritten. Report the skipped count to the user.

### 5. Apply theme

`bun run .claude/skills/apply-theme/apply-theme.ts .xerox/<host>/<slug> --dry-run`, review, then run for real. Light theme only — touch `.dark` only if the user asks or `hasDarkMode` is true. On exit 2, take the font default in the table above. Check the printed LOW CONFIDENCE note and verify the primary color against the screenshot. **Font ceiling:** when the exact font isn't on Google Fonts, every line of text is a few pixels off, so the diff will plateau well above 2% (we saw ~13% with Nunito Sans standing in for Avenir Next). Tell the user this up front and judge progress by the `compare-sections.ts` table, not only the %.

### 6. Design-system pass, then plan, then build

**6a. Design-system pass (before any entries).** Set the global look from measured numbers in `extract.json` (section rects, `theme.h1/h2/button`), not by eye: container max-width, vertical section padding (distance between a divider and the next heading is usually 120–160px), heading scale/weight/tracking, button shape/height/border, radius. Do it in the shared components/tokens (`section-theme.ts`, `collection-header.tsx`, `button.tsx`, `globals.css`) — spacing was the single biggest source of mismatch in the first run.

**6b. Plan (write it, then execute it; no approval needed).** First read the component file and `components/rendering/configs/<type>.ts` of every type you are about to map to, plus `model-snapshot.ts --type <type>` for its real fields: the first run's plan assumed fields and layouts that didn't exist (`flexFragment.icon`, `faqItem` with media) and was corrected only after building. Then write `.xerox/<host>/<slug>/plan.md`: a table with one row per `sections[]` entry — source y/h, what it is, the **content type** (from step 2), the component/layout that renders it, and a "needs" column (`new collection layout`, `new item layoutType`, `new field` [say which existing type you checked first], `stubs: <type>`, `new type` ⇒ hard stop 1, `none`). Collect all needs first so the model/component work happens in one pass, and so every model change can go out in a single MCP round per type.

**6c. Model + components.** Execute the plan: no model, component or entry work that isn't a row in `plan.md`. If the build uncovers something the plan missed, update the plan row first, then do it. Apply the plan's model changes via MCP (Rules of the road), then build the layouts/variants (registry steps and inspector tagging from `AGENTS.md`).

**6d. Entries.** Build **one** section first (the most structurally different one), run compare + `compare-sections.ts`, adjust the shared pattern, then do the rest. Once that pattern is proven, the remaining sections are independent: offer the user a workflow/subagents (one per section, sharing only the registry and layout files through one owner) instead of grinding through them in one context.

- Use the content type from the plan, not a look-alike (`caseStudy` cards, `blogPost` articles, `organization` logos, `quote` testimonials, `factoid` stats). Required fields with no source data are stubbed, not a reason to switch types — see [Stubs](#stubs).
- Create entries with the Contentful MCP (`create_entry`, `publish_entry`) for a handful, but for a whole page write one script in `.xerox/<host>/<slug>/` that holds the data and upserts every entry with deterministic IDs (`xh-…`). Import the shared helpers from `.claude/skills/xerox-page/lib/cma.ts` instead of rewriting them: `loadXerox(import.meta.dir)` (gives `mwAt(n)` / `assetAt(n)`, the mediaWrapper / asset id of `extract.images[n]` (preferred, see the image sheet), `mw(section, n)`, and `rasterMw()`), `upsertEntry(id, type, fields, { tags })`, `ensureEntry` (create only if missing), `patchEntry`, `ref`/`refs`, `doc(...paragraphs)`, `setAccent`, `localImage`, `ensureTag`. It is idempotent, so a failed run is just re-run, and it avoids hundreds of tool calls that each echo a full entry. Text is copied **verbatim**. Entry `internalName` = `Xerox: <slug> – <section>`. Publish everything — compare-page sees the non-draft site. MCP `publish_entry` with several IDs can report failure and publish nothing: publish one ID per call (or use the script).
- **Check field limits as you go** (numbers are from the seed model; the live space can differ, and publish returns a 422 naming the field). Every `Symbol` caps at 255 characters. Notable caps: `collection.items` 10 (an 11-logo wall doesn't fit), `.heading` 80, `.introduction` 300; `quote.quote` 200 (a long testimonial doesn't fit); `caseStudy.metrics` 2, `.customer` 1, `.challenge`/`.outcome` 500; `blogPost.teaser` 200; `callToAction.body` and `banner.body` 500, their `link` 2; `factoid.unit` 5 ("99.99%" is 6); `seo.ogDescription` 200; `navigationItem.children` 5 (footer columns have 6-7 links); `globalSettings` primary/secondary/footer/mobile navigation 5 (a 6-item nav bar), legal 9, announcement 2. Full table: `docs/contentful/choosing-content-types.md` (checked against the seed by `check-docs.ts`); `model-snapshot.ts --live` shows the current ones. Text is copied verbatim, so when it doesn't fit, raise the cap (a logged model change on the existing type) rather than truncating or switching types.
- Set the page `slug` to match the source path so local URL ≈ source URL.

#### Stubs

In the seed only a few fields are required (`title`/`slug` on most page types, `locationName`, `person.internalName`), so a stub is rare: an entry is a stub only when it holds a placeholder for a field the source didn't show. Leave optional fields empty rather than filling them. When a required field has no source value, create the entry anyway:

- Copy visible source text verbatim; otherwise a neutral `Stub: not captured from the source page.` Never invent claims, quotes, dates or numbers. Required enums: first allowed option. Dates: the run date. `slug`: the last segment of the URL the card links to, so `buildUrlFromEntry` matches the source path.
- Tag every stub entry `xerox-stub` (create the tag once with `create_tag`).
- Add a `## Stubs` section to `decisions.md`: type, entry ID, which required fields are placeholders, and the route it links to (and whether that route renders yet).
- Don't build the destination pages unless asked. A card that links to a 404 is expected; say so in the report.

Per-type required fields are in `docs/contentful/choosing-content-types.md`. Before the first entry of a type, check `model-snapshot.ts --type <type> --live`: the live space can differ from the seed.

### 7. Compare and iterate

```
bun run .claude/skills/compare-page/compare-page.ts <url> /<locale>/<path> .xerox/<host>/<slug>/compare [--mask-chrome] [--mask ".carousel"]
```

After each run, also run `bun run .claude/skills/compare-page/compare-sections.ts /<locale>/<path> .xerox/<host>/<slug>` — the per-section scoreboard. It anchors each source section on its first line of text, so a section's height is "distance to the next anchor" on both pages whatever the DOM looks like, and it diffs just that section's aligned crop. Per row: source vs local y/h, Δy, Δh and the aligned mismatch %. The whole-page % mostly measures cumulative offset (it went _up_ while correct sections were added), so fix by the table: biggest |Δh| first, then highest aligned %. Rows that are only a hairline or spacer show as unmatched; that is expected. (`section-offsets.ts` is the older, stricter DOM-based version.) Re-run `compare-page.ts` first so the crops are fresh. To look at a section, cut a side-by-side instead of opening whole-page images: `bun run .claude/skills/compare-page/strips.ts .xerox/<host>/<slug>/compare --y0 <sourceY> --y1 <sourceY+h> --local-offset <Δy>` writes source | local for that range and prints the path to Read (`--side` does the whole page in bands; `--viewport 390` for mobile). Open `diff.png` only when hunting a specific band. Fix in this order — **height delta first** (wrong stacking/spacing/missing section), then the worst bands, then typography (font, weight, size, line-height), then color. Re-run after each fix. Add `--mask` only for regions that can never match (carousels, tickers, live widgets) and log each one. Stop when the finish line is met on both viewports (1440 and 390) — see Finish line — or at a stall (hard stop 3).

### Working efficiently

Where the first full run (contentful.com home, 19 sections) spent the most time and tokens, and what to do instead:

- **Look before you plan.** Run `compare-page` once after the theme step (the local route can be empty; you only need `compare/1440/source.png`), then `bun run .claude/skills/compare-page/strips.ts .xerox/<host>/<slug>/compare` to cut the source into ~1,500px bands and view them with Read. The first run planned from text, then found real layouts in screenshots and changed the model in several rounds. View the source first so model changes land in one batch.
- **One model round per type.** `update_content_type` re-sends and echoes the entire type each time (the `collection` type went out about seven times in the first run, five in the second). Collect every field, layout value and limit change for a type from the plan and apply them together; get the JSON from `model-snapshot.ts --json <type>` instead of a full `get_content_type`.
- **Script the entries** (6d), and format with `bunx prettier --write` _before_ scripted find-and-replace edits; prettier rewraps strings and breaks the match. If a type-check hook fires after every edit (older global setups do; the current one runs once when you stop), apply the dependency first (types → registry types → component → config) or expect transient errors.
- **Rebuilds dominate wall-clock** (about a minute each; the second run did ~12). Batch fixes per rebuild, and use `--no-build` for content-only changes.
- **Compare the right thing.** Content-only changes need no rebuild; code changes need `bun run build` (about a minute). Batch several fixes per rebuild (`serve.sh` is the one-line way). Use `strips.ts` for the source | local view of the band you're fixing instead of viewing whole-page images repeatedly. Use `next dev` to eyeball a style tweak if you like, but only trust numbers from the production server. Shell gotchas on macOS: BSD `sed -i` needs `-i ''` (prefer the Edit tool or a Python replace with an `assert`); `strips.ts` takes negative offsets either as `--local-offset -700` or `--local-offset=-700`; a `&&` chain keeps going into later `;` commands, so don't append log lines after a fragile command.
- **Fan out only after the pattern is proven.** Once one section is verified end to end, sections are independent. If the user asks for a workflow/subagents, give each section its own component file and data block, and keep edits to shared files (`collection.tsx`, the registry, `section-theme.ts`) with one owner.
- **Mobile is its own pass.** Check 390 after desktop heights are close. Typical misses: media ordering (text first on phones), 2-column grids that collapse to 1, section padding that doesn't scale down.

### Known limits

The raster and interactive extraction (Lottie/canvas screenshots, click-through of tabs and accordions, panel images, surfaces) have only been exercised on contentful.com. On a new site, check `rasters/`, `interactive[]` (including `panelImages`) and `sections[].surfaces` in `extract.json` before relying on them, and note any miss in `decisions.md` so the extractor can be improved. Still not captured: avatars/icons inside tab triggers, icon-only link hrefs (social icons), and hover/mega-menu content.

### 8. Report

Start with a **"Decided for you"** list: every default you took (content type chosen, font substituted, suffixed slugs, chrome left alone), every limit raised, every model addition, one line each, so the user can veto after the fact. Then:

Final mismatch % per viewport **and the `compare-sections` table summary** (matched sections, biggest height gaps, highest aligned mismatch), masks used, skipped images, content created (IDs), **stubs and the unbuilt pages they link to**, and anything approximated. Say if any section uses `callToAction` and why it is a real promo. Include:

- **Model additions:** the output of `model-snapshot.ts --diff` (what this build added to the space beyond the seed).
- **Shared-component changes (affect every demo):** every restyle or behavior change to a shared component, token or default (buttons, accordion, carousel, `section-theme`, cards, nav/footer, `DEFAULT_SETTINGS_NAME`), one line each, so the user can review them.
- **Guesses:** URLs, labels or copy not read from the page (social links, tab button hrefs), and anything reused because the extract didn't capture it.

Don't commit — suggest a commit message and let the user do it.

### 9. Improve the docs (optional; ask first, and only after the user confirms the result looks good)

Do **not** start this until the user has said the page looks right: a build in progress produces provisional decisions. Then offer it in one line. If they say yes:

- `docs/` describes the **seed model** and general patterns, never one demo. Demo-specific model additions (`model-snapshot.ts --diff`) stay in that demo's `decisions.md`; don't write them into docs as if every space had them.
- Worth promoting: a better source-pattern → type mapping, a layout/component pattern that other demos will want, a gotcha that cost time. Keep prospect names, copy and branding out.
- Match the codebase's documentation style (verbose, with the "why"); don't trim existing comments.
- After editing `docs/contentful/choosing-content-types.md`, run `bun run .claude/skills/xerox-page/check-docs.ts`: it fails if a required-field or cap claim disagrees with `setup/content-setup.json`.
- Never edit `setup/content-setup.json`. If the seed itself looks wrong or its type descriptions disagree with its fields (e.g. `banner` and `factoid` descriptions mention an eyebrow and a logo that the fields don't have), note it for the maintainer, who re-exports it from a migration (`docs/contributing-upstream.md`).
- Leave the changes uncommitted and suggest a commit message.
