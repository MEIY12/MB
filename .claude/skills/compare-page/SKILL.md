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

## Section offsets (older)

`section-offsets.ts` does the same job by matching the first line of each source section to a top-level local element. It is stricter and misses sections whose local DOM is split or wrapped differently (about a third of rows on contentful.com); prefer `compare-sections.ts`.

```
bun run .claude/skills/compare-page/section-offsets.ts /en-US/home .xerox/<host>/<slug> [--base=http://localhost:3000]
```
