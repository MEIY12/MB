---
name: delete-content
description: Deletes entries and/or assets from a Contentful space — all of them, scoped to a single content type (entries only), or scoped to just entries or just assets. A standalone, one-off cleanup skill — not part of setup-demo-space. Triggers on "delete all content in this space", "clear this space", "wipe all entries", "delete every asset", "delete all entries of this content type".
---

# Delete Content

Deletes entries and/or assets from a space, with no bearing on the content
model itself (content types are untouched — see `delete-content-types` for
that). This is a standalone, destructive cleanup script for clearing a space
between demos or before a content-model change. It is deliberately **not**
part of the `setup-demo-space` chain — run it directly, as a one-off, when
you actually want to empty a space out.

## What it does

Runs `.claude/skills/delete-content/delete-content.ts`, which:

1. Counts what's in scope (entries, assets, or both — optionally scoped to
   one content type) and prints it in a confirmation banner.
2. Requires you to type `DELETE` to proceed, unless `--yes` was passed.
3. For each item in scope: unpublishes it if published, then deletes it.
4. Retries on HTTP 429 (rate limit) with a fixed backoff — this script makes
   far more requests than the provisioning skills, so it's the first one
   likely to actually hit one.
5. Reports a final count of entries/assets deleted, and warns (without
   aborting) about any individual item that failed to delete.

## ⚠ Destructive

This is **irreversible** — deleted entries and assets cannot be restored
via the API. Preview first with `--dry-run` (prints the banner, deletes
nothing); then the confirmation prompt (or `--yes` for scripted use) is the
only safety net. Double-check `CONTENTFUL_SPACE_ID`
and `CONTENTFUL_ENVIRONMENT_ID` in `.env` before running this against
anything you care about.

## Prerequisites

`.env` must have:

- `CONTENTFUL_SPACE_ID`
- `CONTENTFUL_MANAGEMENT_API_TOKEN`
- `CONTENTFUL_ENVIRONMENT_ID` (optional, defaults to `master`)

## Usage

```
# Delete everything (all entries + all assets) in the space/environment
bun run .claude/skills/delete-content/delete-content.ts

# Delete only entries of one content type (assets untouched)
bun run .claude/skills/delete-content/delete-content.ts --content-type=blogPost

# Delete only entries (every content type), leave assets alone
bun run .claude/skills/delete-content/delete-content.ts --entries-only

# Delete only assets, leave entries alone
bun run .claude/skills/delete-content/delete-content.ts --assets-only

# Preview the banner (counts, scope) without deleting anything
bun run .claude/skills/delete-content/delete-content.ts --dry-run

# Skip the "type DELETE to confirm" prompt (e.g. in a script)
bun run .claude/skills/delete-content/delete-content.ts --yes
```

`--content-type` and `--assets-only` can't be combined (assets have no
content type). `--entries-only` and `--assets-only` can't be combined with
each other.

If you also want to delete the content type definitions themselves (not
just their entries), run `delete-content-types` afterward — it refuses to
delete a content type while entries of that type still exist.
