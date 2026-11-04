---
name: compare-page
description: Screenshots a source URL and the local page at desktop (1440) and mobile (390), pixel-diffs them with pixelmatch, and reports mismatch %, height delta and the worst bands. Fourth step of xerox-page and the loop's scoreboard; also usable alone. Triggers on "compare localhost to <url>", "pixel diff this page", "how close is my page to the original".
---

# Compare Page

Both pages get identical preparation so the diff measures layout and styling, not noise: animations/transitions frozen, cookie banners/consent widgets, `<video>` and `<iframe>` hidden, lazy images scrolled in, web fonts awaited.

## Output

Per viewport in `<outDir>/<width>/`: `source.png`, `local.png`, `diff.png` (red = mismatch over a faded copy of the source), `report.json`.

The console prints, per viewport: mismatch %, full-page height of each side and the delta, and the 5 worst 400px bands (where to look next). **A height delta means the layout is stacking differently — fix that before chasing colors.**

Exit code is 0 unless you pass `--max <percent>` and a viewport exceeds it. The mismatch % is a trend line, not a pass/fail: real pages rarely get under ~10% even with an exact font, so judge by section heights and the side-by-side strips.

## Usage

```
bun run .claude/skills/compare-page/compare-page.ts <sourceUrl> <localUrlOrPath> [outDir] [--viewports 1440,390] [--max 2] [--mask ".sel1,.sel2"] [--mask-chrome]
```

- `localUrlOrPath`: a path like `/en-US/blog/my-post` is prefixed with `http://localhost:3000` (serve a **production** build — `bun run build && bun run start`, clearing the port first; `next dev` never goes idle and self-reloads, and the script warns when it detects it; production HTML that merely references `turbopack-*.js` chunks is no longer misread as dev. The page must be published, not draft).
- `--mask`: extra CSS selectors hidden on both pages (carousels, tickers, ads — anything that never matches).
- `--mask-chrome`: also hides header/nav/footer. Use when the site chrome was already recreated on an earlier page (see xerox-page), so the diff scores the content area.

Masks are applied to both sides, so a masked region can't score — note every mask you add in the decision log.

## Strips

`strips.ts` cuts the screenshots compare-page already wrote into pieces you can open with Read, so you don't have to view a 10,000px image or hand-roll crops:

```
bun run .claude/skills/compare-page/strips.ts <outDir> [--viewport 1440] [--band 1500]            # source in bands (look before planning)
bun run .claude/skills/compare-page/strips.ts <outDir> --side [--band 1500]                       # source | local, whole page in bands
bun run .claude/skills/compare-page/strips.ts <outDir> --y0 4200 --y1 5400 [--local-offset 160]   # one range, local side shifted by Δy
```

Files land in `<outDir>/<width>/strips/` and their paths are printed. Use the Δy from `compare-sections.ts` as `--local-offset` to line a section up on both sides (negative values work: `--local-offset -700` or `--local-offset=-700`).

## check.ts and tweak.ts (use these first)

`check.ts` does what `anchors.ts`, `heading-diff.ts` and `align-audit.ts` do, in one browser session, and caches the source measurement so repeat runs only load localhost:

```
bun run .claude/skills/compare-page/check.ts <sourceUrl> <localPath> [--out <compareDir>] [--viewports 1440,390] [--align] [--refresh-source] [--no-cache]
```

`tweak.ts` scores CSS variants on the running production page with no rebuild (height Δ, last drift, Σ|step|, max|step| per variant; lower is better):

```
bun run .claude/skills/compare-page/tweak.ts <sourceUrl> <localPath> [--out <compareDir>] [--viewport 1440] --variant 'name=css' [--variant …]
```

`compare-page.ts --reuse-source` skips re-capturing the source when its screenshot already exists. Shared code lives in `measure.ts`. `anchors.ts`, `heading-diff.ts` and `align-audit.ts` (below) still work on their own.

## Section scoreboard

`compare-sections.ts` is the number to fix by. The whole-page % mostly measures cumulative offset (one section 100px short makes everything below it "wrong"; it can even go _up_ as correct sections are added). This script anchors each source section (from `extract.json`) on its first line of text, finds that text on both the source and the local page, and reports per section:

```
bun run .claude/skills/compare-page/compare-sections.ts /en-US/home .xerox/<host>/<slug> [--viewport=1440] [--base=http://localhost:3000]
```

```
  #   source y/h        local y/h         Δy     Δh   diff%   first line
 13   5343/1242         5040/1082          -303   -160    6.0   one dynamic content platform
```

- **Height** of a section is the distance to the next matched anchor, so it works however the local DOM is nested (unlike `section-offsets.ts`, which needs matching top-level elements).
- **diff%** is the pixel mismatch of that section's crop, aligned on its anchor, taken from `<outDir>/<viewport>/source.png` and `local.png`: run `compare-page.ts` first and again after every rebuild or the crops are stale.
- Unmatched rows are sections with no text (hairline dividers, art-only blocks).
- Footer lines: sum of |Δh|, the 3 biggest height gaps and the 3 highest aligned mismatches. Fix the height gaps first.

## scroll-check.ts (behaviour, not pixels)

Does the page move on its own? Scrolls to `--y` (default 1500), samples `scrollY` every `--every` ms (default 3500) for `--samples` samples, and exits 1 if it changed. Catches carousels/tabs that call `scrollIntoView()` (which scrolls the window) and focus or layout jumps. Screenshots can't show this.

```bash
bun run .claude/skills/compare-page/scroll-check.ts http://localhost:3000/<locale>/<path> [--y 1500] [--every 3500] [--samples 5] [--viewport 1440]
```

## inspect-source.ts (measure the source, don't eyeball it)

Finds the smallest element containing some text on the source (URL or saved `.html`) and prints it and its nearest ancestors (rect, position, background or gradient, radius, shadow, padding), then every visible heading, paragraph, link and image beneath it with rect, font size/weight/line-height, colour and radius. Run it on a heading to see whether a section is `position: sticky`, sits on a gradient wrapper, or is `opacity: 0` (a scroll-reveal a saved copy never ran). Put it in every subagent brief: "match the screenshot" yields approximations, measured numbers converge.

```bash
bun run .claude/skills/compare-page/inspect-source.ts "<text inside the section>" --src <url|file.html> [--depth 3] [--width 1440]
```

## anchors.ts

`anchors.ts` prints the y of every `h1/h2/h3` on the source and on localhost, the drift (local - source) and the step each section added:

```
bun run .claude/skills/compare-page/anchors.ts <sourceUrl> <localPath> [--viewport 390]
```

Both pages are scrolled to the very bottom first, because lazy images change the page height (one source measured 12,288 or 13,019px depending on how far the scroll went). The whole-page % mostly measures cumulative offset and `compare-sections.ts` can use a different capture, so fix heights by the step column, biggest first. Run it at 1440 and 390.

## heading-diff.ts (sticky-sidebar pages)

`heading-diff.ts` is `anchors.ts` restricted to `<main>` headings outside `<aside>`: use it when the page has a sticky sidebar that repeats headings (anchors.ts then matches the wrong ones), or when full-page screenshots blank reveal-on-scroll content (hero, section headings) on both sides. It scrolls through once, then prints source y, local y, drift and per-section step, and a final `__height` row.

```
bun run .claude/skills/compare-page/heading-diff.ts <sourceUrl> <localPath> [--viewport 390]
```

## align-audit.ts (alignment audit)

`align-audit.ts` lists text nodes and images whose left edge differs from the source by more than 6px, or whose width/height differs by more than about 10-15%:

```
bun run .claude/skills/compare-page/align-audit.ts <sourceUrl> <localPath> [--viewport 390]
```

Use it once heights are close and before reporting: heights can match while the nav sits 60px right, a second column starts 20px early or the footer is too wide. Look for patterns (every nav link, every second column). Wrapped-text widths and carousels that start on a different item are noise.

## section-offsets.ts (older)

`section-offsets.ts` does the same job by matching the first line of each source section to a top-level local element. It is stricter and misses sections whose local DOM is split or wrapped differently; prefer `compare-sections.ts`.

```
bun run .claude/skills/compare-page/section-offsets.ts /en-US/home .xerox/<host>/<slug> [--base=http://localhost:3000]
```
