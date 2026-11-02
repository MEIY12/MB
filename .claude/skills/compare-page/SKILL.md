---
name: compare-page
description: Screenshots a source URL and the local page at desktop (1440) and mobile (390), pixel-diffs them with pixelmatch, and reports mismatch %, height delta and the worst bands. Fourth step of xerox-page and the loop's scoreboard; also usable alone. Triggers on "compare localhost to <url>", "pixel diff this page", "how close is my page to the original".
---

# Compare Page

Both pages get identical preparation so the diff measures layout and styling, not noise: animations/transitions frozen, cookie banners/consent widgets, `<video>` and `<iframe>` hidden, lazy images scrolled in, web fonts awaited.

## Output

Per viewport in `<outDir>/<width>/`: `source.png`, `local.png`, `diff.png` (red = mismatch over a faded copy of the source), `report.json`.

The console prints, per viewport: mismatch %, full-page height of each side and the delta, and the 5 worst 400px bands (where to look next). **A height delta means the layout is stacking differently — fix that before chasing colors.**

Exit code 0 only if every viewport is under `--max` (default 2%).

## Usage

```
bun run .claude/skills/compare-page/compare-page.ts <sourceUrl> <localUrlOrPath> [outDir] [--viewports 1440,390] [--max 2] [--mask ".sel1,.sel2"] [--mask-chrome]
```

- `localUrlOrPath`: a path like `/en-US/blog/my-post` is prefixed with `http://localhost:3000` (serve a **production** build — `bun run build && bun run start`, clearing the port first; `next dev` never goes idle and self-reloads, and the script warns when it detects it. The page must be published, not draft).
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

Files land in `<outDir>/<width>/strips/` and their paths are printed. Use the Δy from `section-offsets.ts` as `--local-offset` to line a section up on both sides.

## Section offsets

`section-offsets.ts` explains _where_ the diff comes from. It lists each source section (from `extract.json`) next to the matching local section with `y`/`height` and the deltas:

```
bun run .claude/skills/compare-page/section-offsets.ts /en-US/home .xerox/<host>/<slug> [--base=http://localhost:3000]
```

Fix the largest Δh first, then re-run; Δy errors downstream usually disappear once the sections above them have the right height. Unmatched rows (`—`) are spacer divs or art-only blocks.
