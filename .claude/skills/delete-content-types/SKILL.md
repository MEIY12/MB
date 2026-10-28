---
name: delete-content-types
description: Deletes content type definitions from a Contentful space — all of them, or a single one named by id. A standalone, one-off cleanup skill — not part of setup-demo-space. Refuses (per content type) to delete one with existing entries; use delete-content first. Triggers on "delete all content types", "delete this content type", "wipe the content model", "remove a content type".
---

# Delete Content Types

Deletes content type definitions from a space. This is the content-model
counterpart to `delete-content` (which deletes entries/assets, not types).
It is deliberately **not** part of the `setup-demo-space` chain — run it
directly, as a one-off, when you actually want to tear down a space's
content model.

## What it does

Runs `.claude/skills/delete-content-types/delete-content-types.ts`, which:

1. Resolves the content types in scope (all of them, or just the one named
   by `--content-type`).
2. For each one, checks whether any entries of that type still exist
   (published, draft, or archived) — the CMA refuses to delete a content
   type while any do. Types with lingering entries are **skipped and
   reported**, not treated as a failure of the whole run.
3. Prints a confirmation banner listing how many types will actually be
   deleted vs. blocked, with the exact `delete-content` command to clear
   each blocked type's entries first.
4. Requires you to type `DELETE` to proceed, unless `--yes` was passed.
5. Unpublishes (if published) and deletes each deletable content type.
6. Retries on HTTP 429 (rate limit) with a fixed backoff.

## ⚠ Destructive

This is **irreversible** — deleted content types cannot be restored via the
API. Preview first with `--dry-run` (prints the banner, deletes nothing);
then the confirmation prompt (or `--yes` for scripted use) is the only
safety net.

## Prerequisites

`.env` must have:

- `CONTENTFUL_SPACE_ID`
- `CONTENTFUL_MANAGEMENT_API_TOKEN`
- `CONTENTFUL_ENVIRONMENT_ID` (optional, defaults to `master`)

If any content type you're targeting still has entries, run `delete-content`
first — this skill will tell you exactly which types are blocked and the
command to clear them.

## Usage

```
# Delete every content type in the space/environment
bun run .claude/skills/delete-content-types/delete-content-types.ts

# Delete a single content type by id
bun run .claude/skills/delete-content-types/delete-content-types.ts --content-type=blogPost

# Preview the banner (to-delete / blocked counts) without deleting anything
bun run .claude/skills/delete-content-types/delete-content-types.ts --dry-run

# Skip the "type DELETE to confirm" prompt (e.g. in a script)
bun run .claude/skills/delete-content-types/delete-content-types.ts --yes
```

After running this, `types/contentful/*.ts` is stale for anything deleted —
regenerate with `bun run generate:types` if you're keeping the space around.
