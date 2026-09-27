# project-kernel

A **seed codebase** for spinning up Contentful + Next.js + TypeScript demos. Solutions Engineers fork this repo as a starting point and prompt AI tools to customize it toward a specific prospect's needs. The core features below are already built and working — the heavy commenting exists so both humans and AI agents can understand the _why_ behind each decision before changing it.

**Key design choices:**

- **Always-fresh content** — `force-dynamic` + React `cache()` for request-time deduplication. No `generateStaticParams`, no rebuild needed when content changes. See [Caching](./docs/contentful/caching.md).
- **Type-safe throughout** — generated TypeScript types from the Contentful content model, with a hand-written type layer on top.
- **Documented patterns** — every architectural decision has a doc. Start with [docs/README.md](./docs/README.md) for the recommended reading order.
- **AI-tooling ready** — [`AGENTS.md`](./AGENTS.md) provides cross-vendor AI agent instructions covering architecture, patterns, and anti-patterns.

## Prerequisites

- [Node.js](https://nodejs.org/) (see `.nvmrc` for version)
- [Bun](https://bun.sh/) package manager

## Setup

### 1. Create a Contentful Space

Create a [Contentful](https://www.contentful.com/) account if you don't have one, then create a new space. An empty space is preferred as the setup script will populate it with the required content model and example content.

### 2. Install Contentful Apps

Install the following apps from the Contentful Marketplace into your space:

- [Color Picker](https://www.contentful.com/marketplace/color-picker/) - For selecting theme colors. Configure the app with predefined color values that editors can select from.
- [Closing Time](https://www.contentful.com/marketplace/app/closing-time/) - For scheduling content. No configuration required.
- [Phosphor Icons](https://www.contentful.com/marketplace/app/phosphor-icons/) - For icon selection. Configure which icon weights and positions are available to editors. This project uses positions `start` and `end`.
- @TODO: [Focal Point](https://www.contentful.com/marketplace/image-focal-point/) - Need this app to be updated so it does NOT create content type on install.

Installing these apps first ensures they are available when the content types are created.

### 3. Install Dependencies

```bash
bun install
```

### 4. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Contentful credentials. Most values can be found or created by following [Contentful's authentication docs](https://www.contentful.com/developers/docs/references/authentication/). The preview secret can be any random string — it prevents unauthorized preview access.

```bash
cp .env.example .env
```

| Variable                          | Purpose                             |
| --------------------------------- | ----------------------------------- |
| `CONTENTFUL_SPACE_ID`             | Space identifier                    |
| `CONTENTFUL_ENVIRONMENT_ID`       | Environment ID (usually `master`)   |
| `CONTENTFUL_DELIVERY_API_TOKEN`   | CDA token (published content)       |
| `CONTENTFUL_PREVIEW_API_TOKEN`    | CPA token (draft content)           |
| `CONTENTFUL_MANAGEMENT_API_TOKEN` | CMA token (setup + type generation) |
| `CONTENTFUL_PREVIEW_SECRET`       | Secret for `/api/enable-draft`      |

See [`.env.example`](./.env.example) for the full template and inline comments.

### 5. Run the Setup Script

```bash
bun run setup
```

This will create the content model and seed initial content in your Contentful space.

### 6. Start the Development Server

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### 7. Configure Content Preview (Optional)

To enable the "Open Preview" button in Contentful, you'll need to configure preview URLs for each content type in your Contentful space. This allows editors to preview unpublished content.

Go to **Settings → Content preview** in Contentful and follow the instructions in [Content Preview](./docs/contentful/content-preview.md) to set up the preview URLs.

### 8. Install AI Agent Skills (Optional)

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

## Available Scripts

| Script                   | Description                                                  |
| ------------------------ | ------------------------------------------------------------ |
| `bun run setup`          | Set up content model and seed content                        |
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

## Learn More

- [Contentful Documentation](https://www.contentful.com/developers/docs/) - Learn about Contentful
- [Next.js Documentation](https://nextjs.org/docs) - Learn about Next.js features and API
