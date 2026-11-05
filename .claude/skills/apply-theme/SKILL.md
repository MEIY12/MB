---
name: apply-theme
description: Applies the theme found by extract-page to this project — light-theme color tokens in globals.css, a Google Font swap in layout.tsx and theme-bridge.css. Third step of xerox-page; also usable alone. Triggers on "apply the theme from <url>", "match the colors and fonts of the extracted site".
---

# Apply Theme

Rewrites the project's theme from `extract.json`:

- **`app/globals.css`** (`:root` only): `--background`, `--foreground`, `--card*`, `--popover*`, `--primary`, `--primary-hover` (8% darker), `--primary-foreground`, and `--radius` (from the button's border-radius; skipped above 24px, since a pill button would round every card — set it from a card's radius in `sections[].surfaces` and make `button.tsx` pill-shaped). Primary is the first brand-like (saturated, not near-black/white) color among button background, link color and top backgrounds.
- **`app/layout.tsx`** + **`app/styles/theme-bridge.css`**: replaces Geist with the body Google Font (`--font-body-src` → `--font-sans`). If the h1 font differs, adds a heading font (`--font-heading-src`, plus a marked `@layer base` rule at the end of globals.css).

Light theme only. `.dark` is not touched — apply a dark theme only when the user asks or the source has both modes (`hasDarkMode` in extract.json).

## Fonts: exact match or stop

Source font families are looked up in Google Fonts' public metadata. An exact family match is used automatically. If there is none, **nothing is written**, the script exits 2 and prints popular same-category fonts. The caller decides: under `xerox-page` the default is to take the closest font without asking; used alone, confirm with the user. Pick the closest font (compare category, weight, width, x-height with the source screenshot), then re-run with `--body "<Font>"` and/or `--heading "<Font>"`.

## Usage

```
bun run .claude/skills/apply-theme/apply-theme.ts .xerox/<host>/<slug> [--body "Font"] [--heading "Font"] [--primary "#hex"] [--dry-run]
```

Use `--dry-run` first to preview. Re-running is safe: font regions are regenerated and the heading rule is replaced, not stacked. Decisions are logged to `theme-applied.json` beside `extract.json`.

Muted/secondary/accent/border tokens keep kernel defaults — tune them from the compare-page diff if needed.
