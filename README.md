# project-kernel

![project-kernel](./public/kernel.jpg)

A **seed codebase** for spinning up Contentful + Next.js + TypeScript demos. Solutions Engineers fork this repo per prospect, then prompt AI tools to customize it.

## Prerequisites

- [Node.js](https://nodejs.org/) (see `.nvmrc` for version)
- [Bun](https://bun.sh/) package manager

## Setup

### 1. Fork This Repo

This is a seed codebase — use your Git host's **Fork** button to make a new repo per prospect/demo, then clone your fork. Use a real fork (not "Use this template" or clone + push to a new remote): a fork keeps its git history linked to this repo, which is what lets you [send improvements back](./docs/contributing-upstream.md).

### 2. Install Dependencies

```bash
bun install
```

### 3. Provide Your Org ID and Management Token

You need two Contentful values to get started — everything else is provisioned for you:

- **Org ID** — Contentful web app → Organization settings → General settings.
- **Management API token (CMA token)** — Organization settings → CMA tokens, or Space settings → API keys → Content management tokens if you're reusing an existing space's key.

Have these ready for the next step — the `setup-demo-space` skill (below) creates `.env` from [`.env.example`](./.env.example) and writes them in for you. If you'd rather do it by hand:

```bash
cp .env.example .env
# then fill in CONTENTFUL_ORG_ID and CONTENTFUL_MANAGEMENT_API_TOKEN
```

| Variable                          | Purpose                             |
| --------------------------------- | ----------------------------------- |
| `CONTENTFUL_ORG_ID`               | Organization identifier             |
| `CONTENTFUL_SPACE_ID`             | Space identifier                    |
| `CONTENTFUL_ENVIRONMENT_ID`       | Environment ID (usually `master`)   |
| `CONTENTFUL_DELIVERY_API_TOKEN`   | CDA token (published content)       |
| `CONTENTFUL_PREVIEW_API_TOKEN`    | CPA token (draft content)           |
| `CONTENTFUL_MANAGEMENT_API_TOKEN` | CMA token (setup + type generation) |
| `CONTENTFUL_PREVIEW_SECRET`       | Secret for `/api/enable-draft`      |
| `ENABLE_CONTENTFUL_P13N`          | Personalization (Ninetailed) flag   |

### 4. Run the `setup-demo-space` Skill

With an AI coding assistant that supports skills (this repo's skills live in `.claude/skills/` — see [step 6](#6-install-ai-agent-skills-optional) for other tools), invoke the **`setup-demo-space`** skill — in Claude Code, `/setup-demo-space`, or just ask it to "set up this project."

It asks a few questions up front — org ID/management token if not already set, a space name (or reuse an existing one), content model only vs. plus example content, and whether to set up Contentful Personalization — then runs the rest unattended, in order:

| #   | Skill                           | What it does                                                                                | Run standalone                                                                                                                                                                                            |
| --- | ------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `create-space`                  | Creates the space, environments, an API key, and a preview secret; writes it all to `.env`. | `bun run .claude/skills/create-space/create-space.ts --name="Some Space Name"`                                                                                                                            |
| 2   | `import-content-model`          | Imports the content model (and content, unless content-model-only) via `contentful-cli`.    | `bun run .claude/skills/import-content-model/import-content-model.ts [--content-model-only]` (requires [`contentful-cli`](https://github.com/contentful/contentful-cli): `npm install -g contentful-cli`) |
| 3   | `setup-apps`                    | Installs the marketplace apps this project needs.                                           | `bun run .claude/skills/setup-apps/setup-apps.ts`                                                                                                                                                         |
| 3   | `setup-content-timeline`        | Enables scheduled Releases + Timeline preview.                                              | `bun run .claude/skills/setup-content-timeline/setup-content-timeline.ts`                                                                                                                                 |
| 3   | `setup-content-preview`         | Configures preview URLs so entries open in draft mode.                                      | `bun run .claude/skills/setup-content-preview/setup-content-preview.ts`                                                                                                                                   |
| 3   | `setup-content-personalization` | Provisions Contentful Personalization (Ninetailed) — only if you opted in.                  | `bun run .claude/skills/setup-content-personalization/setup-content-personalization.ts`                                                                                                                   |

Steps 1 and 2 run in order; the four step-3 skills run one after another once step 2 finishes. Each skill also works standalone — run any of them individually if you only need one piece, or if you're setting up a space that already partly exists.

If you'd rather create the space and install apps by hand through the Contentful web app, you can — every skill above is just automation over the same Management API calls.

### 5. Start the Development Server

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result. If you ran any setup skill while `bun run dev` was already running, restart it — Next.js doesn't hot-reload `.env` changes.

Once the space has content, run `bun run generate:types` to generate TypeScript types for the content model (re-run this any time the content model changes).

### 6. Install AI Agent Skills (Optional)

The app runs without this step. Agent skills teach AI coding assistants domain-specific workflows. They are **not** required to build or run the project.

This repo uses the universal [`npx skills`](https://agentskills.io) CLI and a [`skills-lock.json`](./skills-lock.json) manifest. After cloning, install everything pinned in the lockfile into `.agents/skills/`:

```bash
bun run skills:install
```

That runs `npx skills experimental_install`. Installed skills are gitignored and stay on your machine. **Today the lockfile only contains Contentful skills**, but the same pattern works for any skill package — add more with `npx skills add <owner/repo>` and commit the updated lockfile.

**Using a different AI tool?** Any agent that reads [agentskills.io](https://agentskills.io)-compatible skills from `.agents/skills/` works the same way (Cursor, GitHub Copilot, Claude Code, Codex, Gemini CLI, and others). You do not need Cursor specifically.

| Tool                    | How skills load                                                                          |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| Any supported agent     | Run `bun run skills:install` after clone                                                 |
| Add a new skill package | `npx skills add owner/repo` (updates `skills-lock.json`)                                 |
| Without the lockfile    | `npx skills add contentful/skills --all`                                                 |
| Gemini CLI              | `gemini skills install contentful/skills`                                                |
| Claude Code             | `/plugin marketplace add contentful/skills` then `/plugin install contentful@contentful` |

To update installed skills later: `bun run skills:update`

Repo-specific patterns for _this_ codebase (queries, URL helpers, anti-patterns) live in [`AGENTS.md`](./AGENTS.md). Repo-owned skills you write yourself can live in `.agents/skills/` and be committed directly — only third-party skills installed via the CLI go there by default.

## Clearing a Space

Two standalone, destructive skills for wiping a space between demos or before a content-model change. Neither is part of the `setup-demo-space` chain — run them yourself, on purpose, when you actually want to delete something.

| Skill                 | What it does                                                                                                                  | Run standalone                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `delete-content`      | Deletes entries and/or assets — everything, scoped to one content type (entries only), or just entries / just assets.        | `bun run .claude/skills/delete-content/delete-content.ts [options]`       |
| `delete-content-types` | Deletes content type definitions — all of them, or one by id. Skips (and reports) any type that still has entries.           | `bun run .claude/skills/delete-content-types/delete-content-types.ts [options]` |

Both require typing `DELETE` at a confirmation prompt (skip with `--yes`), support `--dry-run` to preview the banner without deleting anything, and retry on rate limits. If a content type still has entries, `delete-content-types` tells you the exact `delete-content --content-type=<id>` command to clear it first. See each skill's `SKILL.md` ([delete-content](./.claude/skills/delete-content/SKILL.md), [delete-content-types](./.claude/skills/delete-content-types/SKILL.md)) for the full flag reference.

## Available Scripts

| Script                   | Description                                                  |
| ------------------------ | ------------------------------------------------------------ |
| `bun run dev`            | Start the development server                                 |
| `bun run build`          | Build for production                                         |
| `bun run lint:fix`       | Auto-fix ESLint issues                                       |
| `bun run format:fix`     | Auto-fix Prettier formatting                                 |
| `bun run validate`       | Run all checks (lint, types, format)                         |
| `bun run generate:types` | Generate TypeScript types from Contentful                    |
| `bun run skills:install` | Install pinned agent skills from skills-lock.json (optional) |
| `bun run skills:update`  | Update installed agent skills to latest versions             |

## Documentation

For architecture, caching, queries, components, and patterns, see the [documentation index](./docs/README.md).

Quick links:

- [Contentful integration](./docs/contentful/overview.md)
- [Content preview setup](./docs/contentful/content-preview.md)
- [Adding components](./docs/components/adding-components.md)

## Key Design Choices

The core features of this codebase are already built and working — the heavy commenting throughout exists so both humans and AI agents can understand the _why_ behind each decision before changing it.

- **Always-fresh content** — `force-dynamic` + React `cache()` for request-time deduplication. No `generateStaticParams`, no rebuild needed when content changes. See [Caching](./docs/contentful/caching.md).
- **Type-safe throughout** — generated TypeScript types from the Contentful content model, with a hand-written type layer on top.
- **Documented patterns** — every architectural decision has a doc. Start with [docs/README.md](./docs/README.md) for the recommended reading order.
- **AI-tooling ready** — [`AGENTS.md`](./AGENTS.md) provides cross-vendor AI agent instructions covering architecture, patterns, and anti-patterns.

## Learn More

- [Contentful Documentation](https://www.contentful.com/developers/docs/) - Learn about Contentful
- [Next.js Documentation](https://nextjs.org/docs) - Learn about Next.js features and API
