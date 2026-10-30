---
name: xerox-page
description: Recreates a live web page in this project from a URL — imports its images as Contentful assets wrapped in mediaWrapper entries, applies its colors and a close Google Font, builds the page from existing components in the right content type, then loops on a pixel diff against localhost until it matches. Triggers on "xerox this page", "recreate <url>", "copy this page into the demo", "make localhost look like <url>".
---

# Xerox Page

Orchestrates `extract-page` → `import-assets` → `apply-theme` → (build entries) → `compare-page` in a loop. Scripts do everything deterministic; you (the agent) do the judgment: content type, section → component mapping, font choice, and fixing the diff.

Work in a `/goal`: keep going until every viewport is under 2% mismatch, and **stop and ask the user** at the stop points below. Never guess past one.

## Stop points (always ask, then continue)

1. The URL isn't clearly one content type (page vs blog post vs event vs case study …).
2. A section has no matching component — build a new one, or approximate with an existing one?
3. `apply-theme` exits 2 (no exact Google Font) — propose the closest font with reasoning, confirm.
4. The diff stalls: no improvement in mismatch % over 3 consecutive iterations.
5. Anything that would overwrite or delete an existing entry/asset (same slug, same internalName).

Everything else: decide, and append one line to `.xerox/<host>/<slug>/decisions.md` (what and why, incl. every `--mask` used).

## Steps

### 0. Preconditions
- `.env` has Contentful credentials; `bun run dev` is running; Chromium installed (`bunx playwright install chromium`).
- Read `AGENTS.md` and `docs/components/` before building — rendering rules (`ComponentResolver`, inspector tagging, `buildUrlFromEntry`, `Link` from `@/components/ui/link`) apply to anything new.

### 1. Extract
`bun run .claude/skills/extract-page/extract-page.ts <url>` → `.xerox/<host>/<slug>/extract.json`. Skim `sections`, `images` skips, `hasDarkMode`.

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
`bun run .claude/skills/apply-theme/apply-theme.ts .xerox/<host>/<slug> --dry-run`, review, then run for real. Light theme only — touch `.dark` only if the user asks or `hasDarkMode` is true. On exit 2, stop point 3. Check the printed LOW CONFIDENCE note and verify the primary color against the screenshot.

### 6. Build the page
- Map each `sections[]` entry to an existing component/content type (`flexFragment`, `collection`, `callToAction`, `banner`, `quote`, …). Use `docs/components/*` and the registry configs for what each can express.
- Create entries with the Contentful MCP (`create_entry`, `publish_entry`) or the CMA. Text is copied **verbatim**; images link to the `mediaWrapperId` from `assets.json`. Entry `internalName` = `Xerox: <slug> – <section>`. Publish everything — compare-page sees the non-draft site.
- If nothing fits a section, stop point 2. New components follow the registry steps and inspector-tagging rules in `AGENTS.md`.
- Set the page `slug` to match the source path so local URL ≈ source URL.

### 7. Compare and iterate
```
bun run .claude/skills/compare-page/compare-page.ts <url> /<locale>/<path> .xerox/<host>/<slug>/compare [--mask-chrome] [--mask ".carousel"]
```
Open `diff.png` (and `source.png` / `local.png`) with Read. Fix in this order — **height delta first** (wrong stacking/spacing/missing section), then the worst bands, then typography (font, weight, size, line-height), then color. Re-run after each fix. Add `--mask` only for regions that can never match (carousels, tickers, live widgets) and log each one. Stop at < 2% on both viewports (1440 and 390), or at a stall (stop point 4).

### 8. Report
Final mismatch % per viewport, masks used, skipped images, content created (IDs), and anything approximated. Don't commit — suggest a commit message and let the user do it.
