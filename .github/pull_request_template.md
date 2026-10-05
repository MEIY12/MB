## What and why

<!-- One or two sentences. Why would most demos need this? -->

## Type

- [ ] New component / layout
- [ ] Bug fix in core
- [ ] Content model change (migration script included)
- [ ] Docs / AGENTS.md

## Checklist

Full details: [docs/contributing-upstream.md](../docs/contributing-upstream.md)

- [ ] Branched from `upstream/main`, one change per PR
- [ ] No prospect-specific names, branding, copy, or `.env` values
- [ ] Follows AGENTS.md patterns; JSDoc headers and comments kept
- [ ] Inspector-mode tags (`usePreviewProps`) on every text / rich text / media field
- [ ] `bun run validate` passes
- [ ] I ran it locally and checked it (describe below)

### Content model changes only

- [ ] Migration script in `setup/migrations/` (tested on a scratch environment)
- [ ] `setup/content-setup.json` **not** edited
- [ ] Regenerated types committed for changed content types only
- [ ] Nothing destructive (no renames, deletes, or new required fields on existing types), or discussed in an issue first
- [ ] Example content needed (describe entries and field values):

## How I tested

<!-- What you ran, what you looked at. Screenshots for visual changes. -->
