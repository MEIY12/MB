---
name: import-content-model
description: Imports the content model (and optionally content) from setup/content-setup.json into your Contentful space via contentful-cli. Triggers on "import content model", "import content", "seed content", "load content model".
---

# Import Content Model

Automates populating a Contentful space with this project's content types — and, optionally, its example entries and assets — using `setup/content-setup.json` and the `contentful-cli` tool.

## What it does

Runs `.claude/skills/import-content-model/import-content-model.ts`, which:

1. Checks that `contentful-cli` is installed (`contentful --version`). If it isn't, prints instructions to install it — this skill does not install it for you.
2. Shells out to `contentful space import` against `setup/content-setup.json`, passing space/environment/management-token flags directly (no `contentful login` needed).
3. Passes `--content-model-only` when requested, importing content types without entries or assets.

Safe to re-run — `contentful space import` diffs against the target space's existing content model.

## Prerequisites

- `contentful-cli` installed globally: `npm install -g contentful-cli`
- `.env` must have:
  - `CONTENTFUL_SPACE_ID`
  - `CONTENTFUL_MANAGEMENT_API_TOKEN`
  - `CONTENTFUL_ENVIRONMENT_ID` (optional, defaults to `master`)

## Usage

```
bun run .claude/skills/import-content-model/import-content-model.ts
```

Content model only, no entries/assets:

```
bun run .claude/skills/import-content-model/import-content-model.ts --content-model-only
```

After it finishes, run `bun run generate:types` to generate TypeScript types for the imported content model.
