---
name: setup-content-preview
description: Configure Contentful's "Content Preview" URLs for this project against localhost via the Management API, so entries open in draft mode through /api/enable-draft instead of needing manual setup in Settings → Content preview. Triggers on "set up content preview", "preview URLs", "configure content preview", "enable draft mode preview".
---

# Setup Content Preview

Automates what `docs/contentful/content-preview.md` otherwise has you click through by hand in Contentful's **Settings → Content preview** UI: one preview URL per content type, pointed at this project's `/api/enable-draft` route.

## What it does

Runs `.claude/skills/setup-content-preview/setup-content-preview.ts`, which:

1. Fetches every content type in the space via the Contentful Management API (CMA).
2. Splits them by routing style, using `CONTENT_TYPES` in `lib/contentful/config.ts` (the same map `app/api/enable-draft/route.ts` uses):
   - Content types with a real route `prefix` (e.g. `blogPost`, `person`) → slug-based URL.
   - Everything else (embedded/component content types) → id-based URL.
3. Replaces any existing `"Localhost"` and `"Localhost Mobile"` preview environments and creates both. The mobile one uses the same URLs plus `&channel=mobile`, so "Open preview → Localhost Mobile" lands on `/{locale}/mobile/...` inside the phone frame (routes with no mobile twin fall back to web).

Safe to re-run any time content types are added or removed — it always replaces the same named config rather than duplicating it. Leaves any other differently-named preview environments (e.g. a deployed one) untouched.

## Prerequisites

`.env` must have:

- `CONTENTFUL_SPACE_ID`
- `CONTENTFUL_ENVIRONMENT_ID` (optional, defaults to `master`)
- `CONTENTFUL_MANAGEMENT_API_TOKEN`
- `CONTENTFUL_PREVIEW_SECRET`

## Usage

```
bun run .claude/skills/setup-content-preview/setup-content-preview.ts
```
