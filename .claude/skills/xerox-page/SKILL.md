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

If the run drops something on purpose (a scroll runway, a widget), log it in `decisions.md` as `deliberate-delta[@1440]: -964 <reason>`: `check.ts` subtracts it and prints the remaining unexplained gap, which is what the finish line is judged on.

The pixel % is a trend line, not the goal, and **2% is not reachable on real pages** (real runs end around 12-19%, even with an exact font). Text blocks a few pixels off, photo-band crops and overlays, animated or mobile-specific art and live content keep it up. Don't chase it. The target, stated in the plan: **every section within ~5% of its source height (checked with heading anchors at 1440 and 390), no missing or approximated sections (listed in the report), and a visual match on side-by-side strips.** Stop when that is met: more rounds on the % are wasted. If the font isn't on Google Fonts expect a few points more.

## Time log

Record where the run goes, so the next one can be tuned from numbers. Mark the **end** of each activity with the label for what just finished (the time since the previous mark is attributed to it): `bun run .claude/skills/xerox-page/phase.ts .xerox/<host>/<slug> <label>`. First mark is `start`. Labels are listed in `phase.ts`'s header; reuse them so repeats add up. One short Bash call each; don't narrate them. Step 8 prints `phase.ts <dir> --summary` in the report.

## Model the thing, not the look

The content type says **what the content is** (a case study, a person, a video, a quote). The place it sits (a collection's layout, a page slot, a nav) decides how it is drawn. A common failure is doing this backwards: looking at the screenshots, picking types that match the shapes, then adding fields to make them fit. Rules that prevent that:

1. **Noun first.** Before opening any `layouts` or components, write one noun per section: "product feature", "use case", "customer quote", "video", "logo wall", "pull statement". Do it from the copy and the `media[]` list, not from the picture. If you can't give a noun, ask.
2. **No noun, no bucket.** If no registered type has that name, say so in the plan as a **gap**. Do not park it in a generic container (`flexFragment`, `callToAction`, `collection` of one) and then add fields until it looks right. A gap is a question for the user (hard stop 1), with a proposed field list.
3. **Playable or embeddable media is its own thing.** Anything in `sections[].media[]` (video, audio, iframe) needs a type that holds the URL, a poster and what it is. A `callToAction` with a poster and a "Watch demo" link that goes nowhere is a lie, not a video. Raise it in step 0.
4. **Context picks the layout, not the entry.** An entry carries no layout knowledge and its component must not branch on whether an optional field is filled (`if (icon) cardA else cardB`): that is a hidden presentation switch. Put the variation in the container (a `collection.layout` value, a page slot) and name layout values for the relationship ("feature grid", "logo wall", "featured stack"), not for a look ("Two Column", "Showcase").
5. **Fields describe the thing.** `title`, `poster`, `videoUrl`, `role`, `eyebrow` are content. `layout`, `align`, `variant`, `columns` and anything shaped like "so it looks like the screenshot" are presentation: they belong in the container or the component. Ask of every field you add: would any other entry of this type also have it?
6. **Stretch gate.** If you use a type for something its description says "Not for", or you need more than one repurposed field, mark the row **stretch** in the plan with the reason. Stretches are listed in the step 0 questions and in the report. Never present a stretch as a clean fit.

## Plan table (write this in `plan.md` before any entry or component work)

| y / h | Noun (what it is) | Context (where it sits) | Type | Fit | Layout comes from | Surface (rgb, radius) | Behaviour | Needs |
| ----- | ----------------- | ----------------------- | ---- | --- | ----------------- | --------------------- | --------- | ----- |

`Fit` is one of **clean**, **stretch (why)** or **gap (proposed type + fields)**. `Layout comes from` names the container (`collection.layout = …`, `uniquePage.hero`, …). A row with `gap` or `stretch` is a question for step 0, not a decision. `Surface` is copied from `sections[].surfaces` in `extract.json` (exact `rgb()` and radius of the card, band or tile), never guessed from tokens: a theme token such as `bg-muted` can equal the page background and make a card invisible. `Behaviour` is copied from `sections[].behaviour` / `stickyStacks` / `carousels` / `gradients` **and from `hover/hover.md`** (static, sticky stack with its steps, carousel N of M, scroll-reveal, shared gradient, hover: scale / underline / overlay fades in / image fades out to reveal text): it is what the screenshot hides, and it decides the layout component, the collection layout and whether the SE needs to be asked about a pinned runway. Add one extra row for any **shared surface**: a gradient or background wrapper that spans several consecutive sections (extent and stops from the probe in `lessons.md`); those sections are drawn transparent inside it. A **carousel or tab strip** gets its own noun ("hero carousel: slides + nav tiles"), and if the source is a saved copy, count tabs against panels: missing panels are stubs to raise in step 0.

## Rules of the road

- **Use the existing content type that models the thing, even when the source shows only some of its fields.** A `caseStudy` card, a `blogPost` for an article/report/ebook, an `organization` for a company logo, a `quote` (+ `person`, `organization`) for a testimonial, a `factoid` for a stat. In the seed model almost nothing is required (only `title`/`slug` and a few others), so most entries are just sparse, not stubs; stub only when a required field has no source value (see [Stubs](#stubs)). The pages those cards link to may stay unbuilt. `callToAction` is for promos with a button, not a catch-all. Full mapping table and a worked example: `docs/contentful/choosing-content-types.md` — read it before the plan, and treat anything it says about the model as the **seed** (`setup/content-setup.json`); the connected space may have changed since (`model-snapshot.ts --diff`).
- **Reuse before adding.** In order: existing type + existing layout → existing type + new/restyled layout → new _content_ field on the existing type → `callToAction` (only for a real promo) → a new type (hard stop 1). Before adding a field to any type, check whether another type already has it (`caseStudy.metrics`, `organization.logo`, `quote.attribution`, `blogPost.teaser`) and link to that type. Adding `logo`/`metrics`/`eyebrow` to `callToAction` so it can imitate another type is the failure mode this rule exists for.
- **A `collection` groups several entries (the group may carry a `heading` / `introduction`). Never use one with zero or one item as a section wrapper.** A heading + body block is a `flexFragment`; a video or other media carries its own title and description on its type; a lone entry goes straight in the page `content`. To restyle a single entry (e.g. a slim strip) add a layout variant to its type. If nothing fits, it is a gap (hard stop 1), not a one-item collection. Rules: `docs/contentful/choosing-content-types.md` → "When a `collection` is right".
- **Match the source; the components are a starting pattern, not a constraint.** If a section can't be reproduced with the stock components, rewrite or extend them (new collection layout + matching item `layoutType`, restyled shared components) — on the content type that models the thing. Don't contort the content to fit — approximating with the wrong component is how a 5,000px height gap happens.
- **No presentation fields on content types** (colors, alignment, spacing, sizes) unless the user asks for one. Only `banner` and `collection` already carry presentation fields (e.g. `collection.layout`); extend those. Use existing fields for per-item variation: `mediaWrapper.accentColor` = a card/band surface color; `mediaWrapper.textOverlay` (Align left/center/right) = how an item's text is aligned (icon columns); a Contentful **tag** (`report`, `article`, …) = a category label (read it with `categoryFromTags`); `theme` on `callToAction`/`collection`/`banner` = surface; `collection.layout` = arrangement. Page `content` items render as `editorial`; for a different look on a single entry (e.g. a slim `callToAction` strip), add a layout variant to its type instead of wrapping it in a one-item `collection`. Content fields are fine to add (e.g. `eyebrow`, `icon`, `tabLabel`) once the reuse-before-adding check above says no other type has them.
- **Content model changes go through the Contentful MCP, directly on the space.** Never edit `setup/content-setup.json` (it only seeds new spaces via the setup skill) and don't hand-roll CMA calls for model changes. Procedure:
  1. `bun run .claude/skills/xerox-page/model-snapshot.ts --json <type>` prints the type's current `fields` array as one line of JSON, ready to edit; use it instead of `get_content_type` (whose full dump is thousands of tokens). `model-snapshot.ts --diff` lists everything the space already changed vs the seed. To avoid hand-editing the array, `bun run .claude/skills/xerox-page/model-patch.ts <type> --add-value <field> "<v>" --add-link <field> a,b --set-max <field> <n> --add-field '<json>'` prints the live fields with those edits applied (read-only; paste its stdout into `update_content_type`).
  2. `update_content_type` **replaces the whole `fields` array** (the tool description says it merges; it does not for fields: paste the full `--json` output, add your field, send all of it) (the API rejects a partial send with "You need to omit a field before deleting it"; nothing changes). Send every existing field, defaults included, plus your edit. It saves a draft: check the echoed result, then `publish_content_type`.
  3. One round per type (each call echoes the entire type); collect all of a type's changes first.
  4. After a dropdown/enum change, run `bun run generate:types`, keep only the changed types (`git checkout -- types/…` for the rest), AND update every hand-written union that mirrors the dropdown (for `collection.layout`: `CollectionCmsLayout` in `components/collection/collection.tsx`, `CollectionLayoutType` + `layoutRegistry` in `components/rendering/layout-registry.ts`). The type-check stop hook fails otherwise. Run `generate:types` **after each publish** and confirm the diff is not empty (it isn't if it ran before the publish landed). Never `git checkout -- types/` the unchanged ones with a loose filter: do it by naming the files you want to keep.
  5. Log every change in `decisions.md`.
     The auto-mode permission classifier can block `update_content_type` ("Modify Shared Resources") even after the user said go. Ask for the permission up front in step 0 (rules for `update_content_type`/`publish_content_type`); if a call is denied, say what you were doing and wait; don't route around it with curl.
- **Adding to a site that already has a run (home, chrome, cards).** Read that folder's `decisions.md`, `plan.md` and the scripts that made the entries you will extend _before_ planning. Reuse the existing IDs (`xh-link-*`, `xh-post-*`, `xh-person-*`) and extend them with `patchEntry` (merges); never `upsertEntry` an existing entry, it replaces every field. Fields shared with the earlier page (`teaser`, `media`) keep their earlier meaning: if the new page needs different text (a hero deck vs a card teaser), that is a new content field on the type (`standfirst`), not an overwrite. Tags are metadata, not fields: `patchEntry` does not touch them (PUT `metadata.tags` directly).
- **Entry `internalName` is unique per content type.** Suffix with a short key after a dash (`New & trending – Christmas`, `View all – Birthday`, `… [p1]`) whenever two entries could share a label; never prefix with the tool or page name.
- **`getSettingsByName` matches `fields.siteName` against `DEFAULT_SETTINGS_NAME`** (`lib/contentful/config.ts`), not the entry's `internalName`. Make the settings entry's `siteName` equal that constant (or change the constant, which every consumer imports). Otherwise the nav and footer silently fall back to the page title.
- **One script owns each page's `content` list.** Entry scripts that create the page shell use `ensureEntry` (never `upsertEntry` with `content: []`: re-running it wipes the sections other scripts added); the section scripts append via `patchEntry`. `uniquePage.content` has no cap.
- **Global image indices are only stable for one `extract.json`.** Scripts that call `x.mwAt(n)` / `x.assetAt(n)` break if you re-run `extract-page` over the same folder (the list shifts). Extract once; to re-extract, write to a new folder (`extract-page.ts <url> <outDir>`) and re-map.
- **Shared components are yours to change.** Each fork is its own demo, so restyling `button`, `accordion`, the carousel, `section-theme`, cards, nav, footer, `--page-gap` or the container is fine and often the fastest fix. Don't hold back. Just list them briefly in the report so the user knows what moved. After restyling a global default such as `button`, re-check the nav and footer: they use it too.
- **Never measure against `next dev`.** It never goes network-idle, hot-reloads mid-capture and can self-reload in a loop. Use `bash .claude/skills/xerox-page/serve.sh [path] [--no-build]`: it kills whatever holds :3000 (a stale `next-server` silently swallows `next start`), builds, starts the production server, waits for a 200 and prints one line (it prints the build error and exits 1 otherwise). compare-page warns if it sees a dev server.

## Hard stops (ask, then continue)

Only for things that are costly or impossible to undo, or that need the user's judgment:

1. A section **or the page itself** needs a **new content type**, **is a gap or a stretch** in the plan table (see [Model the thing, not the look](#model-the-thing-not-the-look)), or contains **video, audio or an embed**. New fields on existing types and new layouts are yours to decide and log; a whole new type, or using a type for something it isn't, is the user's call. A type that exists but has required fields you can't fill is **not** a stop: stub it.
2. Anything that would **overwrite or delete** an existing entry/asset, or `update_content_type` that **removes or retypes a field** on a type that already has entries. Adding fields, layouts, dropdown values or raising a limit is not a stop.
3. The diff stalls: no improvement in section heights / heading-anchor drift (or the mismatch % trend) over 3 consecutive iterations, while the finish line is still unmet. First try one different approach yourself (another mask, a different `compare-sections` diagnosis); ask only if that also fails.
4. **Page type is a toss-up** between two rows of the step 2 table. Ask once, with a recommendation, before building anything; this is asked in step 0, not mid-run.
5. **No usable source: `extract-page` exits 3, or the extract is thin.** Exit 3 means the site served the headless browser an "Access Denied", challenge or maintenance page and nothing was written; a _thin_ extract (4 or fewer sections, 3 or fewer images, page height under ~1500px, exit 0 with the thin-page WARNING) usually means the same with a page the detector didn't recognise (a maintenance notice was once extracted as a real page). Never try to get around it (no header spoofing, stealth patches or headed retries) and never plan from a thin extract. Give the SE the numbered steps in [Getting a saved copy](#getting-a-saved-copy-singlefile) **verbatim**, with the exact drop path `.xerox/<host>/<slug>/source.html`, then wait. On re-run the file is picked up automatically (see [Saved-copy mode](#saved-copy-mode-bot-blocked-sites)).

## Defaults (decide, don't ask)

| Situation                                        | Default                                                                                 | Why it's safe                                          |
| ------------------------------------------------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `apply-theme` exits 2 (no exact Google Font)     | Use the closest font it proposes, note the expected diff plateau                        | Font is two lines in `layout.tsx` / `theme-bridge.css` |
| Same slug or `internalName` already exists       | Create a new entry with a suffixed key (`-xerox`, `[p1]`); never touch the existing one | Nothing is overwritten                                 |
| `globalSettings.domain` is a different real site | Leave `globalSettings` alone, keep chrome in the diff, say so in the report             | Nothing is overwritten                                 |

**Feedback after the first report:** when a comment contradicts a decision in `decisions.md` (a dropped runway, a stub, a substituted font), say how you read it and ask where on the page before reversing; change it once, not twice.

Everything else: decide, and append one line to `.xerox/<host>/<slug>/decisions.md` (what and why, incl. every `--mask` used and every default above you took).

## Steps

### 0. Preconditions, then the up-front questions

Two halves with steps 1–2 between them: do the preconditions now, run steps 1 and 2, then ask the questions.

- Mark `phase.ts … start` (see [Time log](#time-log)). `.env` has Contentful credentials; Chromium installed (`bunx playwright install chromium`); a **production** server on :3000 via `bash .claude/skills/xerox-page/serve.sh` (see Rules of the road). Rebuild after every component change (`serve.sh`); content changes need no rebuild (`serve.sh --no-build` or nothing).
- Run `bun run .claude/skills/xerox-page/model-snapshot.ts --diff` to see how the connected space differs from the seed model.
- **Do steps 1 and 2 before asking anything:** run the extract, look at the source strips, and write the noun table. The questions below include every `gap`, `stretch` and video from that table (with a proposed type and field list for each), so the user decides them once, up front. Don't start the model round or build entries until they've answered.
- **Ask everything up front, in back-to-back `AskUserQuestion` calls (max 4 questions each), before doing any work; then don't interrupt again.** Skip any the user already answered; err on asking more now rather than stopping later. Ask, with a recommended default on each:
  1. Model edits: permission to `update_content_type` / `publish_content_type` on the connected space (add fields, layouts, dropdown values, raise limits; never remove or retype a field on a type that has entries). Include any new content types you propose from the noun table.
  2. Subagents: permission to fan sections out to parallel subagents once one section is proven (default yes; it is faster and cheaper in your context). They write code and entry scripts but never build or touch git; you own shared files, the build and the compare.
  3. Locale and target path (and slug), if not given.
     3b. Scroll runway, **only when `stickyStacks[].runway` > 0**. A pinned stack leaves empty height after its last element so the last item can stay pinned. Keep it (matches the source numbers, reads as a dead gap after the last item) or drop it (shorter page, pixel % rises by design). Recommend dropping it and log the choice.
  4. Page type, **only when step 2 leaves two types about equally plausible**. Recommend one and say why. A wrong page type is expensive to fix (entries, components and the route all depend on it), so ask rather than guess when unsure; there is no default.
  5. Font fallback: if the exact font isn't on Google Fonts, use the closest one and accept a diff plateau (default yes).
  6. Site chrome: build `globalSettings` / nav / footer from the extract when the space has none (default yes; hover menus aren't captured, so nav grouping and footer column labels are guesses), or leave chrome alone.
  7. Stubs and unbuilt destination pages: OK to create sparse/stub entries whose linked pages don't exist yet (default yes).
  8. Scope of polish: desktop only, or desktop + mobile (390) pass (default both).
  9. Docs: after the user confirms the result, offer step 9 (default: offer, don't start).
     Also note once, in the question text, that git commits are left to the user.
  - **Flag the last batch.** Say in the final `AskUserQuestion` text that these are the last questions, and once answered post one line ("no more questions, I'm working now") before the first build, so the SE knows they can step away. If something unexpected needs a decision later, batch it and say so.
- Read `AGENTS.md` and `docs/components/` before building — rendering rules (`ComponentResolver`, inspector tagging, `buildUrlFromEntry`, `Link` from `@/components/ui/link`) apply to anything new.

### 1. Extract

`bun run .claude/skills/extract-page/extract-page.ts <url>` → `.xerox/<host>/<slug>/extract.json`. Field-by-field reference, bot-block handling and known gaps are in `extract-page/SKILL.md`; read its **Known gaps** first. Skim `sections`, `images` skips and `hasDarkMode`, then:

- **Sanity-check the extract before anything else.** A thin extract (see hard stop 5) is not the page: stop and ask for a saved copy. Compare the title and first heading with what the SE named.
- **Probe the hover states of the source** now, not at the end: `bun run .claude/skills/compare-page/hover-probe.ts <url or file://…source.html> --out .xerox/<host>/<slug>` writes `hover/hover.md` and rest/hover screenshots of every element whose hover changes pixels. Open the DRAMATIC screenshots. Typical findings: buttons scale ~1.04, links underline, a tile gets a dark overlay with a label, a card's picture fades out and its text slides up to reveal a teaser. Record each in the plan's Behaviour column and decide **before the model round** what content it needs (an overlay label = the tile's primary link; a reveal = the teaser field), because finding that after the model round costs an extra round per type. CSS `:hover` works on a saved copy; only JS-driven menus are invisible to it.
- Use `interactive[]` verbatim for tab and accordion copy (found by clicking); use `images[].source === "raster"` / `"data-uri"` entries as-is (import-assets uploads them). Marquees repeat, so name each logo by its alt text or nearby name.
- Check `sections[].media` (video/audio/iframe), `sections[].surfaces` (exact `rgb()` and radius; use these instead of sampling screenshots) and `images[].natural`.
- Article pages (blog, guides): also run `bun run .claude/skills/extract-page/article-body.ts <url> <out>/body.json`; it keeps headings, inline links, lists, tables, blockquotes and embedded promos in order (convert with `lib/richtext.ts`).
- Run `bun run .claude/skills/extract-page/image-sheet.ts .xerox/<host>/<slug>` and Read the `images-sheet-*.png` files: the tile number is what `mwAt(n)` takes.

### 2. Pick the content types (use the default if unsure)

**The page.** Choose the type by **what the page is**, not by its URL: source sites rarely use the kernel's route prefixes (`/blog`, `/case-studies`, …), so a path match proves nothing and a path mismatch rules nothing out. Decide from `extract.json` (sections, headings, `meta`) and, for long-form pages, `article-body.ts`:

| The page is …                                                                            | Signals                                                                                                                                        | Type                                    |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| An article, report or guide                                                              | One long body, byline and/or publish date, read time, related posts                                                                            | `blogPost`                              |
| A customer story                                                                         | Named customer, results/metrics, challenge → outcome                                                                                           | `caseStudy`                             |
| An event                                                                                 | Date/time, venue or webinar, registration                                                                                                      | `event`                                 |
| A single person                                                                          | Name, role, bio, photo                                                                                                                         | `person`                                |
| A place                                                                                  | Address, map, hours                                                                                                                            | `location`                              |
| Help or how-to content                                                                   | Q&A, steps, product support                                                                                                                    | `supportArticle`                        |
| A hub that lists other content, filtered or dynamic                                      | Grid/list of cards drawn from one content type                                                                                                 | `contentHub`                            |
| A repeatable kind of page the kernel has no type for (product, solution, integration, …) | The source has several pages sharing one template with their own fields (name, tagline, specs, gallery), usually behind a listing or nav group | **New page type** (proposal, see below) |
| Anything else (home, pricing, about, landing)                                            | Composed of unrelated sections                                                                                                                 | `uniquePage`                            |

`uniquePage` is the answer for composed marketing pages, **not** a fallback for "I'm not sure". If two rows fit about equally (a customer story written as a blog post, a product page with an article body), ask: hard stop 4 below.

**A new page type is a legitimate outcome** when the page is one of a family. **First rule out a type that already exists:** read `components/rendering/content-type-ids.ts` and `model-snapshot.ts --diff` (the connected space and this fork may already have `feature`, `solution`, `video` or others that a previous run added), and check each one's description and fields against the page. Then test: would a second page of this kind reuse the same fields and template (look at the source's nav, a listing page, sibling URLs)? If yes, and no existing type models it, propose a type; if the page is a one-off, it is a `uniquePage` however product-like it sounds. A proposal is a hard stop 1 question in step 0 and must include: the type name, its content fields (apply [Model the thing, not the look](#model-the-thing-not-the-look): no presentation fields), the route prefix, and what you checked in the existing types first. If approved, build it by `docs/components/adding-components.md`, plus what a _page_ type needs on top of a section type: a `CONTENT_TYPES` entry (prefix, label), the slug route `app/[locale]/(site)/<prefix>/[slug]/page.tsx` using `ContentSlugPage` and `buildContentPageMetadata`, the one-line re-export under `app/[locale]/mobile/`, and the `page` layout in its registry config. Put all of it in the plan as one row so the model round and component work happen once. If the user said which type, use it.

**Consequences to state in the plan:** the type decides the local route through its `CONTENT_TYPES` prefix (a `blogPost` for `/resources/guides/x` lives at `/blog/x`), so local URL ≠ source URL for any prefixed type, and the plan's compare path is the local one. Also write the chosen type and the signals that decided it into `decisions.md` and "Decided for you".

**Every section.** Fill in the plan table from [Model the thing, not the look](#model-the-thing-not-the-look): noun first, then the type using `docs/contentful/choosing-content-types.md` (source pattern → type → layouts that fit). Anything you map to `callToAction` needs a one-line reason that it is a promo with a button; anything that plays (video/audio/embed) is a gap until the user says otherwise.

### 3. Import images

`bun run .claude/skills/import-assets/import-assets.ts .xerox/<host>/<slug>` → `assets.json` maps each source URL to `assetId` / `mediaWrapperId`. Existing `xerox-*` items are reused, never overwritten. Report the skipped count to the user.

### 4. Site chrome (once per site)

Fetch `globalSettings` (via `getSettingsByName` or MCP `search_entries`). Compare `domain` to the source origin:

- **Match** → chrome already done. Use `--mask-chrome` in compare-page.
- **No match / kernel default** → first page: update `siteName` (must equal `DEFAULT_SETTINGS_NAME`, see Rules of the road), `logo` (use the `kind: "logo"` mediaWrapper/asset from step 3), `domain`, and navigation/footer entries from `extract.chrome`. Note the live caps (`primaryNavigation` 5, `navigationItem.children` 5) before counting nav items. Then diff with chrome included.
- **`domain` is a different real site** → take the default in the table above.

### 5. Apply theme

`bun run .claude/skills/apply-theme/apply-theme.ts .xerox/<host>/<slug> --dry-run`, review, then run for real. Light theme only — touch `.dark` only if the user asks or `hasDarkMode` is true. On exit 2, take the font default in the table above. Check the printed LOW CONFIDENCE note and verify the primary color against the screenshot. **Font ceiling:** when the exact font isn't on Google Fonts, every line of text is a few pixels off, so the diff will plateau well above 2% (a stand-in font typically leaves it in the low-to-mid teens). Tell the user this up front and judge progress by the `anchors.ts` drift (and the `compare-sections.ts` table), not only the %.

### 6. Design-system pass, then plan, then build

**6a. Design-system pass (before any entries).** Set the global look from measured numbers in `extract.json` (section rects, `theme.h1/h2/button`), not by eye: container max-width, vertical section padding (distance between a divider and the next heading is usually 120–160px), heading scale/weight/tracking, button shape/height/border, radius. Do it in the shared components/tokens (`section-theme.ts`, `collection-header.tsx`, `button.tsx`, `globals.css`) — spacing is usually the single biggest source of mismatch. Also set the **container max-width** (check 1440 and ≥1867) and measure the **gaps between sections** from the extract rects into the plan; a long list of sections where each gap is within ~50px of the global token is the goal, and any section that differs by more (a logo strip hugging the hero) gets its own negative margin, decided now.

**6b. Plan (write it, then execute it; no approval needed).** First read the component file and `components/rendering/configs/<type>.ts` of every type you are about to map to, plus `model-snapshot.ts --type <type>` for its real fields: plans that assume fields and layouts that don't exist (`flexFragment.icon`, `faqItem` with media) get corrected only after building. Then write `.xerox/<host>/<slug>/plan.md`: a table with one row per `sections[]` entry — source y/h, what it is, the **content type** (from step 2), the component/layout that renders it, and a "needs" column (`new collection layout`, `new item layoutType`, `new field` [say which existing type you checked first], `stubs: <type>`, `new type` ⇒ hard stop 1, `none`). Collect all needs first so the model/component work happens in one pass, and so every model change can go out in a single MCP round per type.

**Before the first model round, check where each entry will live.** For every field an entry is going into (`collection.items`, `uniquePage.content`, `flexFragment.body` embeds, `navigationItem.children`, `caseStudy.metrics`, …) compare the planned child types against that field's allowed link types in `model-snapshot.ts --type <parent> --live`, and add any missing type to the same round. A type that isn't allowed in `collection.items` costs an extra round on the busiest type. Do the same for caps (`quote.quote`, `factoid.unit`, `navigationItem.children`): list every source string that exceeds one and raise them now. Include the page's own `content` and `hero` fields: a new type must be allowed in `uniquePage.content` before a script can put it there.

Also write down, for each adjacent pair of sections, the source gap (end of one → start of next, from the extract rects) in the plan, so spacing is set from numbers rather than tuned by trial and error afterwards. A single global gap token can't match varying source gaps: use it for the typical value and add per-section spacing only where a gap differs by more than ~40px.

**6c. Model + components.** Execute the plan: no model, component or entry work that isn't a row in `plan.md`. If the build uncovers something the plan missed, update the plan row first, then do it. Apply the plan's model changes via MCP (Rules of the road), then build the layouts/variants (registry steps and inspector tagging from `AGENTS.md`).

**6d. Entries.** Build **one** section first (the most structurally different one), run compare + `compare-sections.ts`, adjust the shared pattern, then **fan the rest out to parallel subagents without asking again** (approved in step 0): see [Subagent fan-out](#subagent-fan-out). Skip the fan-out only if fewer than ~5 sections remain.

- Use the content type from the plan, not a look-alike (`caseStudy` cards, `blogPost` articles, `organization` logos, `quote` testimonials, `factoid` stats). Required fields with no source data are stubbed, not a reason to switch types — see [Stubs](#stubs).
- Create entries with the Contentful MCP (`create_entry`, `publish_entry`) for a handful, but for a whole page write one script in `.xerox/<host>/<slug>/` that holds the data and upserts every entry with deterministic IDs (`xh-…`). Import the shared helpers from `.claude/skills/xerox-page/lib/cma.ts` instead of rewriting them: `loadXerox(import.meta.dir)` (gives `mwAt(n)` / `assetAt(n)`, the mediaWrapper / asset id of `extract.images[n]` (preferred, see the image sheet), `mw(section, n)`, and `rasterMw()`), `upsertEntry(id, type, fields, { tags })`, `ensureEntry` (create only if missing), `patchEntry`, `ref`/`refs`, `doc(...paragraphs)`, `setAccent`, `localImage`, `ensureTag`. It is idempotent, so a failed run is just re-run, and it avoids hundreds of tool calls that each echo a full entry. Text is copied **verbatim**. Entry `internalName` = the plain descriptor an editor would recognise (the heading or title the entry shows, e.g. `New & trending`, `Peanuts Santa Express Tabletop Decoration`), with **no `Xerox:` or page prefix**; the `xh-…` ID already marks where it came from. Publish everything — compare-page sees the non-draft site. MCP `publish_entry` with several IDs can report failure and publish nothing: publish one ID per call (or use the script).
- **Check field limits as you go** (numbers are from the seed model; the live space can differ, and publish returns a 422 naming the field). Every `Symbol` caps at 255 characters. Notable caps: `collection.items` 10 (an 11-logo wall doesn't fit), `.heading` 80, `.introduction` 300; `quote.quote` 200 (a long testimonial doesn't fit); `caseStudy.metrics` 2, `.customer` 1, `.challenge`/`.outcome` 500; `blogPost.teaser` 200; `callToAction.body` and `banner.body` 500, their `link` 2; `factoid.unit` 5 ("99.99%" is 6); `seo.ogDescription` 200; `navigationItem.children` 5 (footer columns have 6-7 links); `globalSettings` primary/secondary/footer/mobile navigation 5 (a 6-item nav bar), legal 9, announcement 2. Full table: `docs/contentful/choosing-content-types.md` (checked against the seed by `check-docs.ts`); `model-snapshot.ts --live` shows the current ones. Text is copied verbatim, so when it doesn't fit, raise the cap (a logged model change on the existing type) rather than truncating or switching types.
- Set the page `slug` to match the source path so local URL ≈ source URL.
- **As soon as the page shell exists, post both links in chat** (local URL and the Contentful entry link, formats in step 8) so the SE knows where to look while the build continues. A space that already holds earlier runs also holds their pages and settings; name which one is new.

#### Subagent fan-out

Run after one section is proven. One message, all agents in parallel, `general-purpose`, each with a full brief (they know nothing else).

- **Split** the remaining sections into 3-5 groups by shared components, so no two agents restyle the same file (e.g. case-study cards / icon columns + stats + closing / quotes + resources + logo wall / tabs + accordions). Give each a script prefix (`10-`, `20-`, …) **and an entry-id prefix** (`xh-hero-*`, `xh-stack-*`) so two agents never upsert the same id; write both in `brief.md`. After the fan-out, check the scripts and the space for duplicate ids and `internalName`s before assembling.
- **Brief each with:** the live URL and goal, `AGENTS.md`, `plan.md`, `decisions.md`, a worked example script (`02-…ts`), the source band images to Read (`compare/1440/strips/source-N.png`, band N = y 1500N..1500(N+1)) and the image-sheet indices, content width / container / colours, and the rules below.
- **Source measurements:** point every agent at `bun run .claude/skills/compare-page/inspect-source.ts "<text in the section>" --src <source url or file>` (rect, fonts, colours, radius, shadow, padding of the section and its children). Briefs that say "match the screenshot" yield approximations; briefs with measured numbers converge. **File ownership:** list in each brief the files that agent alone may edit (its components and configs, its scripts) and the shared files it must not touch (`collection.tsx`, `collection-layouts.tsx`, `layout-registry.ts`, `config.ts`, `globals.css`); agents report layout needs and you apply them. Register new content types (`content-type-ids.ts`, `configs/index.ts`) and scaffold placeholder components/configs yourself before launching, so no two agents edit the registry. Settle theme-level concerns before launching, because agents can report them but not edit shared files: a surface that spans two collections, carousel card width, how a callToAction with media registers.
- **Agent rules:** write components, configs and an idempotent entry script, and RUN the script. Verify only with `bunx tsc --noEmit -p .`, `bunx eslint <files>` and `bunx prettier --write <touched files>`. Never run `serve.sh` / `build` / dev server / `compare-page.ts`, never touch git, never change the content model (report needs: field, cap or allowed-type) and never edit page `content` order. Prefer new files; edit shared files (`collection.tsx`, `layout-registry.ts`, `configs/*`, `globals.css`, `ui/*`) only with small exact-string inserts after re-reading.
  - **Read-only checks are allowed** against the server the lead already built (`:3000`): after running their entry script, an agent can run `check.ts <url> <path> --no-cache --viewports 1440` and `strips.ts` to see their section's heading drift. Entry (data) changes show up immediately; component changes do not until the lead rebuilds, so for those they report and the lead checks.
  - **Keep each file compiling at every save** (a type-checking stop hook fails on half-written files). `react-hooks/rules-of-hooks` catches `if (x) return …` before a hook call, which two agents wrote.
  - **Items inside collections sit in a `display: contents` wrapper**, so CSS like `:first-child` on a grid must target the wrapper's child too (`[&>:first-child>*]`).
  - **Open every image they save** (logo crops were mislabeled once). When copy exceeds a field cap, report it: never truncate text to fit (one agent cut two teasers with "…").
  - **Shared context goes once in `.xerox/<host>/<slug>/brief.md`**, started from [`brief-template.md`](./brief-template.md) (it holds the rules every run needed: report gaps instead of working around them, reduced-motion autoplay, text colour, thumbnail sizing, the shared-surface rule, file ownership); each prompt points at it instead of repeating it.
  - **Report in under 250 words:** top-level entry IDs in page order, files changed, shared-file edits, model needs, stubs, guesses, approximations.
- **You (lead) then:** apply the reported model needs in one round per type, re-run scripts that were blocked on them, write `99-assemble.ts` (one script owns `uniquePage.content` order), `tsc`, one `serve.sh`, one compare, and iterate. Agents can't see renders, so expect a polish pass: do it by the `compare-sections` table, biggest |Δh| first. Do a quick render check (scrolled screenshot, see `lessons.md`) as soon as the first agent returns (one build, one strip of its section) rather than after all five: wrong assumptions repeat across agents otherwise. Rule out the cheap errors first: logos matched to the right people, quote marks not doubled, text colour on dark surfaces (the rich-text styles override inherited colours, so set the colour on the paragraphs explicitly).
- Agents' prettier runs can reformat neighbours' files; ignore formatting-only diffs.

#### Stubs

In the seed only a few fields are required (`title`/`slug` on most page types, `locationName`, `person.internalName`), so a stub is rare: an entry is a stub only when it holds a placeholder for a field the source didn't show. Leave optional fields empty rather than filling them. When a required field has no source value, create the entry anyway:

- Copy visible source text verbatim; otherwise a neutral `Stub: not captured from the source page.` Never invent claims, quotes, dates or numbers. Required enums: first allowed option. Dates: the run date. `slug`: the last segment of the URL the card links to, so `buildUrlFromEntry` matches the source path.
- Tag every stub entry `xerox-stub` (create the tag once with `create_tag`).
- Add a `## Stubs` section to `decisions.md`: type, entry ID, which required fields are placeholders, and the route it links to (and whether that route renders yet).
- Don't build the destination pages unless asked. A card that links to a 404 is expected; say so in the report.

Per-type required fields are in `docs/contentful/choosing-content-types.md`. Before the first entry of a type, check `model-snapshot.ts --type <type> --live`: the live space can differ from the seed.

#### Article pages (blog / guides) pattern

The mapping below holds for most long-form articles:

| Source piece                                                         | Models as                                                           | Notes                                                                                                                           |
| -------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Hero card: breadcrumb, category, title, deck, date, read time, image | `blogPost` page layout                                              | Category = first Contentful tag; read time computed from word count; deck = `standfirst` if it differs from the card `teaser`   |
| TL;DR / key takeaways box                                            | `flexFragment` embedded in the body                                 | `embedded-block` layout (callout); heading + body is exactly its shape                                                          |
| Comparison tables, pull quotes, lists                                | native rich-text table / blockquote / list                          | Style in `.blogBody`; table card wrapper is in `rich-text.tsx`                                                                  |
| Mid/end-of-article promo with image and button                       | `callToAction`, embedded in the body                                | A real promo; `embedded-block` layout                                                                                           |
| Sidebar "On this page" + promo                                       | `BlogSectionNav` + the body's first embedded `callToAction`         | Reusing the body's CTA is a hidden coupling: list it in `plan.md` and the report as an approximation (or give the page a field) |
| Meet the author                                                      | `person` (`bio` rich text, avatar) via `blogPost.author`            | `shortBio` caps at 500                                                                                                          |
| Related posts                                                        | sparse `blogPost` entries via `relatedContent`                      | Their pages stay unbuilt; say so in the report                                                                                  |
| FAQ                                                                  | `faqItem`s in an Accordion `collection`, linked from `blogPost.faq` | The collection's heading carries "FAQ" / "FAQs about X"; text is in `extract.interactive`                                       |

When you derive something from another field instead of giving it its own (sidebar promo from the body, read time from word count, eyebrow from a tag), say so in `plan.md` so it shows up under "Guesses".

### 7. Compare and iterate

```
bun run .claude/skills/compare-page/compare-page.ts <url> /<locale>/<path> .xerox/<host>/<slug>/compare [--mask-chrome] [--mask ".carousel"]
```

After each run, run `check.ts` (below; it replaces running `anchors.ts`, `heading-diff.ts` and `align-audit.ts` separately) and optionally `bun run .claude/skills/compare-page/compare-sections.ts /<locale>/<path> .xerox/<host>/<slug>` — the per-section scoreboard. It anchors each source section on its first line of text, so a section's height is "distance to the next anchor" on both pages whatever the DOM looks like, and it diffs just that section's aligned crop. Per row: source vs local y/h, Δy, Δh and the aligned mismatch %. The whole-page % mostly measures cumulative offset (it went _up_ while correct sections were added), so fix by the `anchors.ts` step column (biggest first), then use this table to find which section's aligned % is worst. Rows that are only a hairline or spacer show as unmatched; that is expected. Re-run `compare-page.ts` first so the crops are fresh. To look at a section, cut a side-by-side instead of opening whole-page images: `bun run .claude/skills/compare-page/strips.ts .xerox/<host>/<slug>/compare --y0 <sourceY> --y1 <sourceY+h> --local-offset <Δy>` writes source | local for that range and prints the path to Read (`--side` does the whole page in bands; `--viewport 390` for mobile). Open `diff.png` only when hunting a specific band. Fix in this order — **height delta first** (wrong stacking/spacing/missing section), then the worst bands, then typography (font, weight, size, line-height), then color. Re-run after each fix. Add `--mask` only for regions that can never match (carousels, tickers, live widgets) and log each one. Stop when the finish line is met on both viewports (1440 and 390) — see Finish line — or at a stall (hard stop 3).

**Deliberate omissions and the pixel %:** when a section is dropped on purpose (a personalized row, a widget), the whole-page % turns into a measure of offset (one run read 56% with every built section within ~2px). Run `bun run .claude/skills/compare-page/trim-source.ts <source.html> --hide "<selector>" --local http://localhost:3000/<locale>/<path>` to write `source-trimmed.html` with the block collapsed and the page heights equalized at 1440 and 390, and compare against it into a separate `compare-trimmed/` folder (the same run read 12% at 1440). Report both numbers and say which source each used.

**Autoplay and captures:** the compare tools emulate `prefers-reduced-motion`, so every autoplaying carousel must stop its timer under `usePrefersReducedMotion()` (`lib/use-reduced-motion.ts`); otherwise the capture catches a later slide and heights drift. `scroll-check.ts` does not emulate it, because it needs the ticks.

**Behaviour check before the report:** `bun run .claude/skills/compare-page/scroll-check.ts http://localhost:3000/<locale>/<path>` scrolls down and samples `scrollY` through a couple of autoplay ticks; it fails if a carousel moves the page (`scrollIntoView`). Screenshots can't show this.

**Before the report, run the alignment audit** at 1440 and 390: `bun run .claude/skills/compare-page/align-audit.ts <url> /<locale>/<path> [--viewport 390]`. It lists text and images whose left edge, width or height differ from the source (nav links, second-column starts, footer width, wrapped headings). Heights can match while columns sit 20-60px off; fix the patterns it shows (every nav link, every second column) before reporting.

**Faster loop (use these before reaching for a rebuild):**

- `compare-page.ts … --reuse-source` skips re-capturing the source when `compare/<width>/source.png` exists (the source doesn't change between iterations). Drop it after changing `--mask`/`--mask-chrome`, since masks are baked into the source shot.
- `bun run .claude/skills/compare-page/check.ts <url> /<locale>/<path> --out .xerox/<host>/<slug>/compare [--align]`: heading drift + page height at 1440 and 390 (add `--align` for the left-edge/width audit) in one browser session. The source measurement is cached in `compare/<width>/source-measure.json`, so repeat runs only load localhost (a few seconds); `--refresh-source` re-measures it. Headings are matched by text, main-only, so sticky sidebars don't break it.
- `bun run .claude/skills/compare-page/tweak.ts <url> /<locale>/<path> --out … --variant 'gap-7=:root{--page-gap:7rem}' --variant 'gap-9=:root{--page-gap:9rem}'`: injects each CSS variant into the running production page, re-measures and prints height Δ, last drift, Σ|step| and max|step| per variant, **no rebuild**. Use it for any spacing/size value (`--page-gap`, heading size, section padding), then write the winner into the code and rebuild once. Plain CSS only; Tailwind classes that weren't emitted by the build don't exist at runtime.

### 8. Report

Run `phase.ts .xerox/<host>/<slug> --summary` and include its output (where the time went) at the end of the report. Start with **where to look**: the local URL (e.g. `http://localhost:3000/<locale>/<slug>`, built with `buildUrlFromEntry` so a type's route prefix is right) and the Contentful entry link for the page (`https://app.contentful.com/spaces/<CONTENTFUL_SPACE_ID>/environments/<CONTENTFUL_ENVIRONMENT_ID>/entries/<entry id>`, ids from `.env`). Say that earlier runs' pages in the same space are separate. Then a **"Decided for you"** list: every default you took (content type chosen, font substituted, suffixed slugs, chrome left alone), every limit raised, every model addition, one line each, so the user can veto after the fact. Then:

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

## Reference

### Working efficiently

Model rounds, scripted entries and fan-out are covered in Rules of the road and step 6. Symptom → fix entries are in [`lessons.md`](./lessons.md) (read it when something misbehaves, and add to it in the same shape). Beyond those:

- **Look at the source before planning:** run `compare-page` once after the theme step (the local route can be empty; you only need `compare/1440/source.png`), then `strips.ts` for ~1,500px bands to Read. Planning from extracted text alone finds the real layouts late and changes the model in several rounds.
- **Measure with heading anchors** (`check.ts`, `anchors.ts`, `heading-diff.ts`) at 1440 and 390; the whole-page % is a trend line.
- **Probe computed margins before touching a spacing token**, and set `my-0` on every new `<section>`.

### Getting a saved copy (SingleFile)

Give the SE exactly these steps (they are also printed by `extract-page.ts` on exit 3). Do not shorten them; each step exists because a run went wrong without it.

1. **Install SingleFile** in the browser they normally use (Chrome Web Store → search "SingleFile", by gildas; also available for Firefox and Edge). Pin it to the toolbar.
2. **Open the page URL in that browser** and let it fully load. Use the same region/language you want to copy, and be logged out unless the demo needs the logged-in state.
3. **Scroll slowly to the bottom and back to the top** so lazy images and scroll-reveal sections load. Dismiss cookie banners and pop-ups first; a saved consent wall ends up in every screenshot.
4. **Click the SingleFile toolbar icon.** It downloads one `.html` file when its badge finishes (a few MB to ~20MB is normal).
5. **Move or rename the file to** `.xerox/<host>/<slug>/source.html` (create the folders if needed). No SingleFile: Chrome `Cmd/Ctrl+S` → Format "Webpage, Complete" and the same destination; it is a bit less faithful (images become separate files).
6. **Open the saved file in a browser once**: it should look like the real page, not an error or a half-loaded one. Then tell the agent it is there.

Tell the SE what you saw ("the site returned a maintenance page / Access Denied") so they know why, and that hover menus and anything script-driven will be missing from the copy.

### Saved-copy mode (bot-blocked sites)

With `source.html` in `.xerox/<host>/<slug>/` (or `--html <file> [--url <original>]`), `extract-page` and `article-body` read the saved file instead of the live site, and everything else follows from that:

- Use `file:///<abs path>/source.html` wherever a step takes the source URL (`compare-page`, `check`, `anchors`, `heading-diff`, `align-audit`, `tweak`) and always pass `--out`/`outDir`, since a `file:` URL has no host to name the folder. `compare-sections` uses `source.html` in the folder automatically.
- A SingleFile save is often minified with no `</head>`: to inject CSS or a script into it, append `<style>`/`<script>` to the END of the file (`trim-source.ts` does).
- The diff compares against the saved render, not the live site: say so in the report ("source: saved copy") and under "Decided for you".
- Scripts are stripped from a saved copy, so tabs and accordions can't be clicked. `interactive[]` is filled by reading each panel via `aria-controls` instead; anything that only exists after a script runs is not captured. Hover/dropdown content is often still in the file as hidden markup (check `navPanels[]` and grep `source.html`), so verify before logging a gap in `decisions.md`.
- Ask the SE for specific panel text only if a section needs it.

### Known limits

Subagents can't render, so visual defects surface only in the lead's compare after fan-out. Extractor coverage on unfamiliar sites, and the `--root` escape hatch, are in `lessons.md` → "Extractor coverage". A bot-blocked source can only be recreated from a saved copy (hard stop 5): no hover menus, and the diff is against the saved render.
