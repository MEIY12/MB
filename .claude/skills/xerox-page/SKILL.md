---
name: xerox-page
description: Recreates a live web page in this project from a URL — imports its images as Contentful assets wrapped in mediaWrapper entries, applies its colors and a close Google Font, builds the page in the right content type (rewriting components and adding collection layouts where the stock ones can't match the source), then loops on a pixel diff against localhost until it matches. Triggers on "xerox this page", "recreate <url>", "copy this page into the demo", "make localhost look like <url>".
---

# Xerox Page

Orchestrates `extract-page` → `import-assets` → `apply-theme` → (build entries) → `compare-page` in a loop. Scripts do everything deterministic; you (the agent) do the judgment: content type, section → component mapping, font choice, and fixing the diff.

Work in a `/goal`. Ask once up front (step 0), then run uninterrupted: **stop and ask only at the hard stops below**, and never guess past one. Everything else gets a default, a line in `decisions.md`, and a mention under "Decided for you" in the report.

**Never stop between phases to ask "continue?" or "say go".** Finishing extract, theme, the plan or the first section is not a checkpoint: `plan.md` needs no approval (step 6b), and fan-out to subagents is pre-approved in step 0. The only reasons to stop are the hard stops, a failure you can't route around, or the finish line. Before each long tool call (build, compare, script run, subagent fan-out) post a one-line status so the user isn't left guessing.

## Secondary goals: tokens and wall-clock

Both are goals, equal to quality. Concretely: (1) fan out to subagents as soon as one section is proven (6d) instead of grinding through sections in one context; (2) one model round per content type (collect every change first); (3) script entries rather than calling MCP per entry; (4) read screenshots as bands/strips, never whole-page images repeatedly; (5) batch fixes per rebuild; (6) don't re-read files you just wrote or echo full MCP responses into your own reasoning. If a step can be done by a script, don't spend tokens doing it by hand.

## Finish line

The pixel % is a trend line, not the goal, and **2% is not reachable on real pages** (runs ended at ~12-19%, including one with an exact font). Text blocks a few pixels off, photo-band crops and overlays, animated or mobile-specific art and live content keep it up. Don't chase it. The target, stated in the plan: **every section within ~5% of its source height (checked with heading anchors at 1440 and 390), no missing or approximated sections (listed in the report), and a visual match on side-by-side strips.** Stop when that is met: more rounds on the % are wasted. If the font isn't on Google Fonts expect a few points more.

## Order of work (by impact)

1. **Setup that makes numbers trustworthy:** production server, port cleared, full extract (rasters, interactive text, logos).
2. **Look at the source** (see [Working efficiently](#working-efficiently)) before planning: the extract's text doesn't show card shapes, alignment, or which sections are really one component. Also check `sections[].media` in `extract.json`: a `<video>`/`<audio>`/`<iframe>` is a video, not an image.
3. **Global look** (design-system pass): spacing, heading scale, buttons, container. This moved the diff more than anything else. Check the container at **two widths: 1440 and ≥1867** (Tailwind's default `container` steps up to 96rem at the 2xl breakpoint, so a page that matches at 1440 can be 250px too wide on a big monitor).
4. **Name what every section _is_, then write the plan** (see [Model the thing, not the look](#model-the-thing-not-the-look)): a noun per section first, an existing type or a flagged gap second, layouts and model changes third, all decided in one pass. This happens **before** the up-front questions in step 0, so every new type and every stretch of a type goes to the user in that single round, not into the report afterwards.
5. **Build one section end to end**, compare it with `compare-sections.ts`, and fix the pattern before batching the rest. A wrong assumption (padding, heading size, card shape) then costs one section, not twenty.
6. **Details last:** pills, icons, nav search, small alignments.

## Model the thing, not the look

The content type says **what the content is** (a case study, a person, a video, a quote). The place it sits (a collection's layout, a page slot, a nav) decides how it is drawn. An early run did this backwards: it looked at the screenshots, picked types that matched the shapes, and then added fields to make them fit. Rules that prevent that:

1. **Noun first.** Before opening any `layouts` or components, write one noun per section: "product feature", "use case", "customer quote", "video", "logo wall", "pull statement". Do it from the copy and the `media[]` list, not from the picture. If you can't give a noun, ask.
2. **No noun, no bucket.** If no registered type has that name, say so in the plan as a **gap**. Do not park it in a generic container (`flexFragment`, `callToAction`, `collection` of one) and then add fields until it looks right. A gap is a question for the user (hard stop 1), with a proposed field list.
3. **Playable or embeddable media is its own thing.** Anything in `sections[].media[]` (video, audio, iframe) needs a type that holds the URL, a poster and what it is. A `callToAction` with a poster and a "Watch demo" link that goes nowhere is a lie, not a video. Raise it in step 0.
4. **Context picks the layout, not the entry.** An entry carries no layout knowledge and its component must not branch on whether an optional field is filled (`if (icon) cardA else cardB`): that is a hidden presentation switch. Put the variation in the container (a `collection.layout` value, a page slot) and name layout values for the relationship ("feature grid", "logo wall", "split intro"), not for a look ("Two Column", "Showcase").
5. **Fields describe the thing.** `title`, `poster`, `videoUrl`, `role`, `eyebrow` are content. `layout`, `align`, `variant`, `columns` and anything shaped like "so it looks like the screenshot" are presentation: they belong in the container or the component. Ask of every field you add: would any other entry of this type also have it?
6. **Stretch gate.** If you use a type for something its description says "Not for", or you need more than one repurposed field, mark the row **stretch** in the plan with the reason. Stretches are listed in the step 0 questions and in the report. Never present a stretch as a clean fit (an earlier plan called a play button over a poster image "a real promo").

## Plan table (write this in `plan.md` before any entry or component work)

| y / h | Noun (what it is) | Context (where it sits) | Type | Fit | Layout comes from | Needs |
| ----- | ----------------- | ----------------------- | ---- | --- | ----------------- | ----- |

`Fit` is one of **clean**, **stretch (why)** or **gap (proposed type + fields)**. `Layout comes from` names the container (`collection.layout = …`, `uniquePage.hero`, …). A row with `gap` or `stretch` is a question for step 0, not a decision.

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
  4. After a dropdown/enum change, run `bun run generate:types`, keep only the changed types (`git checkout -- types/…` for the rest), AND update every hand-written union that mirrors the dropdown (for `collection.layout`: `CollectionCmsLayout` in `components/collection/collection.tsx`, `CollectionLayoutType` + `layoutRegistry` in `components/rendering/layout-registry.ts`). The type-check stop hook fails otherwise. Run `generate:types` **after each publish** and confirm the diff is not empty (it isn't if it ran before the publish landed). Never `git checkout -- types/` the unchanged ones with a loose filter: do it by naming the files you want to keep.
  5. Log every change in `decisions.md`.
     The auto-mode permission classifier can block `update_content_type` ("Modify Shared Resources") even after the user said go. Ask for the permission up front in step 0 (rules for `update_content_type`/`publish_content_type`); if a call is denied, say what you were doing and wait; don't route around it with curl.
- **Entry `internalName` is unique per content type.** Suffix with a key (`… [p1]`) whenever two entries could share a label.
- **`getSettingsByName` matches `fields.siteName` against `DEFAULT_SETTINGS_NAME`** (`lib/contentful/config.ts`), not the entry's `internalName`. Make the settings entry's `siteName` equal that constant (or change the constant, which every consumer imports). Otherwise the nav and footer silently fall back to the page title.
- **One script owns each page's `content` list.** Entry scripts that create the page shell use `ensureEntry` (never `upsertEntry` with `content: []`: re-running it wipes the sections other scripts added); the section scripts append via `patchEntry`. `uniquePage.content` has no cap.
- **Global image indices are only stable for one `extract.json`.** Scripts that call `x.mwAt(n)` / `x.assetAt(n)` break if you re-run `extract-page` over the same folder (the list shifts). Extract once; to re-extract, write to a new folder (`extract-page.ts <url> <outDir>`) and re-map.
- **Shared components are yours to change.** Each fork is its own demo, so restyling `button`, `accordion`, the carousel, `section-theme`, cards, nav, footer, `--page-gap` or the container is fine and often the fastest fix. Don't hold back. Just list them briefly in the report so the user knows what moved.
- **Never measure against `next dev`.** It never goes network-idle, hot-reloads mid-capture and can self-reload in a loop. Use `bash .claude/skills/xerox-page/serve.sh [path] [--no-build]`: it kills whatever holds :3000 (a stale `next-server` silently swallows `next start`), builds, starts the production server, waits for a 200 and prints one line (it prints the build error and exits 1 otherwise). compare-page warns if it sees a dev server.

## Hard stops (ask, then continue)

Only for things that are costly or impossible to undo, or that need the user's judgment:

1. A section needs a **new content type**, **is a gap or a stretch** in the plan table (see [Model the thing, not the look](#model-the-thing-not-the-look)), or contains **video, audio or an embed**. New fields on existing types and new layouts are yours to decide and log; a whole new type, or using a type for something it isn't, is the user's call. A type that exists but has required fields you can't fill is **not** a stop: stub it.
2. Anything that would **overwrite or delete** an existing entry/asset, or `update_content_type` that **removes or retypes a field** on a type that already has entries. Adding fields, layouts, dropdown values or raising a limit is not a stop.
3. The diff stalls: no improvement in section heights / heading-anchor drift (or the mismatch % trend) over 3 consecutive iterations, while the finish line is still unmet. First try one different approach yourself (another mask, a different `compare-sections` diagnosis); ask only if that also fails.

## Defaults (decide, don't ask)

| Situation                                        | Default                                                                                 | Why it's safe                                          |
| ------------------------------------------------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| URL isn't clearly one content type               | Pick the closest registered type from `CONTENT_TYPES`, preferring `uniquePage`          | Changing a page's type later is one re-point           |
| `apply-theme` exits 2 (no exact Google Font)     | Use the closest font it proposes, note the expected diff plateau                        | Font is two lines in `layout.tsx` / `theme-bridge.css` |
| Same slug or `internalName` already exists       | Create a new entry with a suffixed key (`-xerox`, `[p1]`); never touch the existing one | Nothing is overwritten                                 |
| `globalSettings.domain` is a different real site | Leave `globalSettings` alone, keep chrome in the diff, say so in the report             | Nothing is overwritten                                 |

Everything else: decide, and append one line to `.xerox/<host>/<slug>/decisions.md` (what and why, incl. every `--mask` used and every default above you took).

## Steps

### 0. Preconditions

- `.env` has Contentful credentials; Chromium installed (`bunx playwright install chromium`); a **production** server on :3000 via `bash .claude/skills/xerox-page/serve.sh` (see Rules of the road). Rebuild after every component change (`serve.sh`); content changes need no rebuild (`serve.sh --no-build` or nothing).
- Run `bun run .claude/skills/xerox-page/model-snapshot.ts --diff` to see how the connected space differs from the seed model.
- **Do steps 1 and 2 before asking anything:** run the extract, look at the source strips, and write the noun table. The questions below include every `gap`, `stretch` and video from that table (with a proposed type and field list for each), so the user decides them once, up front. Don't start the model round or build entries until they've answered.
- **Ask everything up front, in back-to-back `AskUserQuestion` calls (max 4 questions each), before doing any work; then don't interrupt again.** Skip any the user already answered; err on asking more now rather than stopping later. Ask, with a recommended default on each:
  1. Model edits: permission to `update_content_type` / `publish_content_type` on the connected space (add fields, layouts, dropdown values, raise limits; never remove or retype a field on a type that has entries). Include any new content types you propose from the noun table.
  2. Subagents: permission to fan sections out to parallel subagents once one section is proven (default yes; it is faster and cheaper in your context). They write code and entry scripts but never build or touch git; you own shared files, the build and the compare.
  3. Locale and target path (and slug), if not given.
  4. Page type, only if not obvious from the URL.
  5. Font fallback: if the exact font isn't on Google Fonts, use the closest one and accept a diff plateau (default yes).
  6. Site chrome: build `globalSettings` / nav / footer from the extract when the space has none (default yes; hover menus aren't captured, so nav grouping and footer column labels are guesses), or leave chrome alone.
  7. Stubs and unbuilt destination pages: OK to create sparse/stub entries whose linked pages don't exist yet (default yes).
  8. Scope of polish: desktop only, or desktop + mobile (390) pass (default both).
  9. Docs: after the user confirms the result, offer step 9 (default: offer, don't start).
     Also note once, in the question text, that git commits are left to the user.
- Read `AGENTS.md` and `docs/components/` before building — rendering rules (`ComponentResolver`, inspector tagging, `buildUrlFromEntry`, `Link` from `@/components/ui/link`) apply to anything new.

### 1. Extract

`bun run .claude/skills/extract-page/extract-page.ts <url>` → `.xerox/<host>/<slug>/extract.json`. Skim `sections`, `images` skips, `hasDarkMode`. Two things the extractor captures that plain text scraping misses: `images[].source === "raster"` (Lottie/canvas/inline-SVG art screenshotted to `rasters/*.png`; import-assets uploads them) and `interactive[]` (the text behind every tab and accordion row, found by clicking — use it verbatim instead of guessing hidden copy). Also: `interactive[].panelImages` and `images[].fromPanel` (images revealed by each click, e.g. one screenshot per tab; they are added to `images[]` so import-assets uploads them), `images[].natural` (intrinsic size: SVGs are authored at display size, rasters are usually 2x), and `sections[].surfaces` (colored cards/bands with exact `rgb()` and radius: use these instead of sampling screenshots). Then run `bun run .claude/skills/extract-page/image-sheet.ts .xerox/<host>/<slug>` and Read the `images-sheet-*.png` files: numbered tiles show which image is which (the number is what `mwAt(n)` takes). Read the **Known gaps** at the bottom of `extract-page/SKILL.md` first: section text is capped, carousel logos/avatars are often base64 and skipped, and the source page height can change between loads.

### 2. Pick the content types (use the default if unsure)

**The page.** Match the URL to a registered type in `components/rendering/content-type-ids.ts` — `uniquePage` for general pages, `blogPost`, `event`, `caseStudy`, `location`, `person`, `supportArticle`, … Check `lib/contentful/config.ts` `CONTENT_TYPES` for route prefixes. If the user said which, use it.

**Every section.** Fill in the plan table from [Model the thing, not the look](#model-the-thing-not-the-look): noun first, then the type using `docs/contentful/choosing-content-types.md` (source pattern → type → layouts that fit). Anything you map to `callToAction` needs a one-line reason that it is a promo with a button; anything that plays (video/audio/embed) is a gap until the user says otherwise.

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

**6a. Design-system pass (before any entries).** Set the global look from measured numbers in `extract.json` (section rects, `theme.h1/h2/button`), not by eye: container max-width, vertical section padding (distance between a divider and the next heading is usually 120–160px), heading scale/weight/tracking, button shape/height/border, radius. Do it in the shared components/tokens (`section-theme.ts`, `collection-header.tsx`, `button.tsx`, `globals.css`) — spacing was the single biggest source of mismatch in the first run. Also set the **container max-width** (check 1440 and ≥1867) and measure the **gaps between sections** from the extract rects into the plan; a long list of sections where each gap is within ~50px of the global token is the goal, and any section that differs by more (a logo strip hugging the hero) gets its own negative margin, decided now.

**6b. Plan (write it, then execute it; no approval needed).** First read the component file and `components/rendering/configs/<type>.ts` of every type you are about to map to, plus `model-snapshot.ts --type <type>` for its real fields: the first run's plan assumed fields and layouts that didn't exist (`flexFragment.icon`, `faqItem` with media) and was corrected only after building. Then write `.xerox/<host>/<slug>/plan.md`: a table with one row per `sections[]` entry — source y/h, what it is, the **content type** (from step 2), the component/layout that renders it, and a "needs" column (`new collection layout`, `new item layoutType`, `new field` [say which existing type you checked first], `stubs: <type>`, `new type` ⇒ hard stop 1, `none`). Collect all needs first so the model/component work happens in one pass, and so every model change can go out in a single MCP round per type.

**Before the first model round, check where each entry will live.** For every field an entry is going into (`collection.items`, `uniquePage.content`, `flexFragment.body` embeds, `navigationItem.children`, `caseStudy.metrics`, …) compare the planned child types against that field's allowed link types in `model-snapshot.ts --type <parent> --live`, and add any missing type to the same round. In the contentful.com run, `factoid` wasn't allowed in `collection.items` and cost an extra round on the busiest type. Do the same for caps (`quote.quote`, `factoid.unit`, `navigationItem.children`): list every source string that exceeds one and raise them now.

Also write down, for each adjacent pair of sections, the source gap (end of one → start of next, from the extract rects) in the plan, so spacing is set from numbers rather than tuned by trial and error afterwards. A single global gap token can't match varying source gaps: use it for the typical value and add per-section spacing only where a gap differs by more than ~40px.

**6c. Model + components.** Execute the plan: no model, component or entry work that isn't a row in `plan.md`. If the build uncovers something the plan missed, update the plan row first, then do it. Apply the plan's model changes via MCP (Rules of the road), then build the layouts/variants (registry steps and inspector tagging from `AGENTS.md`).

**6d. Entries.** Build **one** section first (the most structurally different one), run compare + `compare-sections.ts`, adjust the shared pattern, then **fan the rest out to parallel subagents without asking again** (approved in step 0): see [Subagent fan-out](#subagent-fan-out). Skip the fan-out only if fewer than ~5 sections remain.

- Use the content type from the plan, not a look-alike (`caseStudy` cards, `blogPost` articles, `organization` logos, `quote` testimonials, `factoid` stats). Required fields with no source data are stubbed, not a reason to switch types — see [Stubs](#stubs).
- Create entries with the Contentful MCP (`create_entry`, `publish_entry`) for a handful, but for a whole page write one script in `.xerox/<host>/<slug>/` that holds the data and upserts every entry with deterministic IDs (`xh-…`). Import the shared helpers from `.claude/skills/xerox-page/lib/cma.ts` instead of rewriting them: `loadXerox(import.meta.dir)` (gives `mwAt(n)` / `assetAt(n)`, the mediaWrapper / asset id of `extract.images[n]` (preferred, see the image sheet), `mw(section, n)`, and `rasterMw()`), `upsertEntry(id, type, fields, { tags })`, `ensureEntry` (create only if missing), `patchEntry`, `ref`/`refs`, `doc(...paragraphs)`, `setAccent`, `localImage`, `ensureTag`. It is idempotent, so a failed run is just re-run, and it avoids hundreds of tool calls that each echo a full entry. Text is copied **verbatim**. Entry `internalName` = `Xerox: <slug> – <section>`. Publish everything — compare-page sees the non-draft site. MCP `publish_entry` with several IDs can report failure and publish nothing: publish one ID per call (or use the script).
- **Check field limits as you go** (numbers are from the seed model; the live space can differ, and publish returns a 422 naming the field). Every `Symbol` caps at 255 characters. Notable caps: `collection.items` 10 (an 11-logo wall doesn't fit), `.heading` 80, `.introduction` 300; `quote.quote` 200 (a long testimonial doesn't fit); `caseStudy.metrics` 2, `.customer` 1, `.challenge`/`.outcome` 500; `blogPost.teaser` 200; `callToAction.body` and `banner.body` 500, their `link` 2; `factoid.unit` 5 ("99.99%" is 6); `seo.ogDescription` 200; `navigationItem.children` 5 (footer columns have 6-7 links); `globalSettings` primary/secondary/footer/mobile navigation 5 (a 6-item nav bar), legal 9, announcement 2. Full table: `docs/contentful/choosing-content-types.md` (checked against the seed by `check-docs.ts`); `model-snapshot.ts --live` shows the current ones. Text is copied verbatim, so when it doesn't fit, raise the cap (a logged model change on the existing type) rather than truncating or switching types.
- Set the page `slug` to match the source path so local URL ≈ source URL.

#### Subagent fan-out

Run after one section is proven. One message, all agents in parallel, `general-purpose`, each with a full brief (they know nothing else).

- **Split** the remaining sections into 3-5 groups by shared components, so no two agents restyle the same file (e.g. case-study cards / icon columns + stats + closing / quotes + resources + logo wall / tabs + accordions). Give each a script prefix (`10-`, `20-`, …).
- **Brief each with:** the live URL and goal, `AGENTS.md`, `plan.md`, `decisions.md`, a worked example script (`02-…ts`), the source band images to Read (`compare/1440/strips/source-N.png`, band N = y 1500N..1500(N+1)) and the image-sheet indices, content width / container / colours, and the rules below.
- **File ownership:** list in each brief the files that agent alone may edit (its components and configs, its scripts) and the shared files it must not touch (`collection.tsx`, `collection-layouts.tsx`, `layout-registry.ts`, `config.ts`, `globals.css`); agents report layout needs and you apply them. Register new content types (`content-type-ids.ts`, `configs/index.ts`) and scaffold placeholder components/configs yourself before launching, so no two agents edit the registry. In the palmata run the two edits that crossed this line were small, but they were avoidable.
- **Agent rules:** write components, configs and an idempotent entry script, and RUN the script. Verify only with `bunx tsc --noEmit -p .` and `bunx prettier --write <touched files>`. **Never** run `serve.sh` / `build` / dev server / compare-page, never touch git, never change the content model (report needs: field, cap or allowed-type) and never edit page `content` order. Prefer new files; edit shared files (`collection.tsx`, `layout-registry.ts`, `configs/*`, `globals.css`, `ui/*`) only with small exact-string inserts after re-reading. Report in under 250 words: top-level entry IDs in page order, files changed, shared-file edits, model needs, stubs, guesses, approximations. Also tell them: verify with `bunx eslint <files>` as well as `tsc` (the `react-hooks/rules-of-hooks` rule catches `if (x) return …` before a hook call, which two agents wrote); write shared context once in `.xerox/<host>/<slug>/brief.md` and point each agent at it instead of repeating it; items inside collections are wrapped in a `display: contents` element, so CSS like `:first-child` on a grid must target the wrapper's child too (`[&>:first-child>*]`); and **open every image they save** (logo crops were mislabeled once).
- **You (lead) then:** apply the reported model needs in one round per type, re-run scripts that were blocked on them, write `99-assemble.ts` (one script owns `uniquePage.content` order), `tsc`, one `serve.sh`, one compare, and iterate. Agents can't see renders, so expect a polish pass: do it by the `compare-sections` table, biggest |Δh| first. Do a quick render check as soon as the first agent returns (one build, one strip of its section) rather than after all five: wrong assumptions repeat across agents otherwise. Rule out the cheap errors first: logos matched to the right people, quote marks not doubled, text colour on dark surfaces (the rich-text styles override inherited colours, so set the colour on the paragraphs explicitly).
- Agents' prettier runs can reformat neighbours' files; ignore formatting-only diffs.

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
- **Fan out only after the pattern is proven.** Once one section is verified end to end, sections are independent: fan out per [Subagent fan-out](#subagent-fan-out) (pre-approved in step 0), with each section on its own component file and data block and shared-file edits kept small.
- **Don't tune a global token by feel.** In the contentful.com run `--page-gap` was changed four times (4 → 7 → 11 → 9 → 7rem) chasing a whole-page % that mostly measures cumulative offset. Set it once from the measured gaps in the plan, then judge by `compare-sections` Δh, not the page %.
- **Mobile is its own pass.** Check 390 after desktop heights are close. Typical misses: media ordering (text first on phones), 2-column grids that collapse to 1, section padding that doesn't scale down.
- **Measure with anchors, not eyeballs.** Write a small Playwright script that prints the `y` of 8-10 heading texts on the source and on localhost; the drift between sections shows up immediately and you can fix the gap that causes it (in one run a logo strip that got the global gap on both sides pushed everything below it down about 170px). The source page height can change between loads: choose one capture (the one `compare-page` uses) as the baseline and say so.
- **Check widths at two viewports before polishing.** Compare element `x`/`width` of the container edges, hero columns, and card columns at 1440 **and** 1867 (or 1920). Equal there means the layout is structurally right; every later mismatch is detail.
- **Run a caps pass during planning.** Compare every source string with the live field caps (`model-snapshot.ts --live`): headings, quotes, teasers. Raise them in the same model round as the other changes (one run needed three extra rounds: a collection heading, a quote and a blog teaser all exceeded their caps).
- **Spot tools can mislead.** If `compare-sections.ts` disagrees with what a side-by-side strip shows (it reported a 650px height gap that the strips didn't), trust the strips and the anchor measurements.
- **Clean up temp scripts** (`_probe.ts`, `_ys.ts`) before finishing; they live in the `.xerox` folder.

- **Measure with heading anchors, not the whole-page %.** Print the `y` of every `h1/h2/h3` on the source and on localhost (a ~15-line Playwright script, keep it in the xerox folder as `_ys.ts`) and fix the biggest drift first. It is exact where `compare-sections.ts` is not (that table used a different source capture than `compare-page` when the source height changed between loads: it reported a 616px gap that didn't exist). Run it at 1440 and 390.
- **Probe before tuning a spacing token.** `app/globals.css` has `section { my-24 }` (96px top and bottom) and flex gaps don't collapse margins, so a section inside `.stack` gets `--page-gap` + 192px. The palmata run measured 224px between sections where the source had ~176. Check the computed margins of a section's ancestors (a 10-line probe) before touching `--page-gap`; new section layouts should set `my-0` and let the gap be the only spacing. Then set the gap from the measured source gaps and use a negative margin only where one gap differs by more than ~40px.
- **Pixel % is mostly drift, not fonts (once the font is exact).** With an exact font, the remaining mismatch comes from text blocks sitting 10-50px off (every line then counts as wrong), crops and overlays of photo bands, and art that differs on mobile. Judge by the heading anchors and a side-by-side strip, use the % as a trend line, and don't spend rounds chasing it. Do not build special tooling to score photo areas separately: the images are the downloaded originals, so what differs is crop, overlay and position, which the strips show faster.
- **Hide cookie/consent banners and the sticky header before taking raster screenshots** (element or clip captures of art, video posters, logos). A consent popup was baked into the first hero art. Add a style tag hiding `[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i]` before the screenshot, and open every saved raster before uploading it.
- **Video posters: screenshot once, right after load.** A full-page screenshot can catch a player in a transient state (the palmata page showed a green splash that the live page doesn't show on load). Capture the video's container element right after load, open it, and move on; don't hunt for frames or install ffmpeg.
- **Stand-alone sections are usually a collection plus a layout, not a new type.** A statement band, a video intro and a diagram section were all "heading + intro (+ one item)" collections with a `Split Intro` layout; logo strips and feature/solution grids were collections with new layout values. Before proposing a gap in the plan, ask whether a container layout (the "context picks the layout" rule) covers it. A gap is for a thing with its own content, like `feature` or `video`.
- **Mobile (390) is its own checklist:** logo walls wrap to two rows (use `flex-nowrap overflow-hidden` below `md`); fixed image heights (`h-[400px]`) should become an aspect ratio below `md`; buttons go full width; check the mobile art, since the source often swaps in a different mobile hero image that you can't match from desktop captures.
- **Field names to remember:** `link` has `label` and `urlTarget` (not `url`); `globalSettings` has no description field (use a microcopy entry); `organization.logo` is an Asset link (`localImage` returns the mediaWrapper id; the asset id is `xh-asset-<key>`); `localImage` skips re-upload for an existing key and mediaWrapper `internalName` must be unique, so re-capturing an image needs a new key AND a new alt text.
- **Run entry scripts from the repo root** (`bun run .xerox/<host>/<slug>/NN-x.ts`): `.env` isn't found from the xerox folder. Scripts import the helpers with `../../../.claude/skills/xerox-page/lib/cma`.

### Known limits

`compare-sections.ts` crashes at `--viewport=390` ("Image sizes do not match" in pixelmatch): judge mobile by the page % and `strips.ts --side --viewport 390` until that's fixed. Subagents can't render or compare, so visual defects surface only in the lead's compare after fan-out.

The raster and interactive extraction (Lottie/canvas screenshots, click-through of tabs and accordions, panel images, surfaces) have only been exercised on contentful.com. On a new site, check `rasters/`, `interactive[]` (including `panelImages`) and `sections[].surfaces` in `extract.json` before relying on them, and note any miss in `decisions.md` so the extractor can be improved. Still not captured: avatars/icons inside tab triggers, icon-only link hrefs (social icons), and hover/mega-menu content.

### 8. Report

Start with a **"Decided for you"** list: every default you took (content type chosen, font substituted, suffixed slugs, chrome left alone), every limit raised, every model addition, one line each, so the user can veto after the fact. Then:

Final mismatch % per viewport **and the `compare-sections` table summary** (matched sections, biggest height gaps, highest aligned mismatch), masks used, skipped images, content created (IDs), **stubs and the unbuilt pages they link to**, and anything approximated. Say if any section uses `callToAction` and why it is a real promo. Include:

- **Model additions:** the output of `model-snapshot.ts --diff` (what this build added to the space beyond the seed).
- **Shared-component changes:** a one-line list of the shared components, tokens and defaults you restyled, so the user knows what moved (no review needed unless they ask).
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
