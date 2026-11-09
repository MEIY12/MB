---
name: create-space
description: Creates a new Contentful space under CONTENTFUL_ORG_ID that runs entirely on the default "master" environment (no main/empty environments or alias; opt in with --with-environments), generates an API key and preview secret, and writes it all into .env. Triggers on "create a Contentful space", "provision a new space", "set up a new space", "create demo space".
---

# Create Space

Automates the space-creation step Contentful's web app otherwise has you click through by hand: create a space, set up its environments, and generate the credentials this project needs to run.

## What it does

Runs `.claude/skills/create-space/create-space.ts`, which:

1. Creates a new space under `CONTENTFUL_ORG_ID` with the given name.
2. Uses the default `master` environment as is. **No `main` or `empty` environment and no alias**: environment aliases currently break personalization, so this is the default. `.env` always gets `CONTENTFUL_ENVIRONMENT_ID=master`. Pass `--with-environments` to opt back in: `master` becomes an alias of a `main` environment (non-fatal if the org's plan has no aliasing) and an `empty` environment is created alongside it, each waited on until `ready`.
3. Creates an API key enabled on `master` (plus `main` and `empty` with `--with-environments`), giving CDA (Delivery) and CPA (Preview) tokens.
4. Generates `CONTENTFUL_PREVIEW_SECRET` if one isn't already set in `.env`.
5. Writes `CONTENTFUL_SPACE_ID`, `CONTENTFUL_ENVIRONMENT_ID`, `CONTENTFUL_DELIVERY_API_TOKEN`, `CONTENTFUL_PREVIEW_API_TOKEN`, and `CONTENTFUL_PREVIEW_SECRET` into `.env`.

This is **not idempotent** — every run creates a new space. If `CONTENTFUL_SPACE_ID` is already set and you want to reuse that space instead, skip this skill.

## Prerequisites

`.env` must have:

- `CONTENTFUL_ORG_ID`
- `CONTENTFUL_MANAGEMENT_API_TOKEN`

## Usage

```
bun run .claude/skills/create-space/create-space.ts --name="Some Space Name"
```

After it finishes, run `import-content-model` to populate the new space, then the other setup skills (`setup-apps`, `setup-content-timeline`, `setup-content-preview`, and optionally `setup-content-personalization` and `setup-content-workflow`). Or use `setup-demo-space` to run the whole chain in one go.
