---
name: import-assets
description: Uploads the content images and logo found by extract-page to Contentful as published assets and wraps each in a published mediaWrapper entry, writing an assets.json URL→ID map. Second step of xerox-page; also usable alone. Triggers on "import the images from <url>", "upload extracted assets".
---

# Import Assets

Takes `extract.json` from `extract-page` and, for every image tagged `content` or `logo`:

1. Creates an asset by Contentful fetching the source URL (no local download), processes it, and publishes it.
2. Creates and publishes a `mediaWrapper` entry: `internalName` (the alt text or file name, no tool or page prefix), `image` link, `altText` (≤150 chars), `caption` (only if ≤50 chars), `textOverlay` "Align left". `focalPoint` is left empty.

Writes `assets.json` beside `extract.json`: `{ locale, mapping: { <src>: { assetId, mediaWrapperId, kind, reused } }, notes }`.

## Safety

IDs are a hash of the source URL (`xerox-<hash>`, `xerox-mw-<hash>`). Existing assets/entries are **reused, never overwritten**, so re-runs are safe and never touch entries you edited. Failures and dropped captions are listed in `notes`.

## Prerequisites

`.env`: `CONTENTFUL_SPACE_ID`, `CONTENTFUL_ENVIRONMENT_ID` (optional), `CONTENTFUL_MANAGEMENT_API_TOKEN`.

## Usage

```
bun run .claude/skills/import-assets/import-assets.ts .xerox/<host>/<slug>
```

## Notes

- `file:` srcs (rasterized Lottie/canvas art from extract-page) are uploaded through the Upload API instead of by URL.
- The mediaWrapper `internalName` ends with a short hash of the source URL (`… ·1a2b3c`) because `internalName` is unique and two different images often share alt text.
