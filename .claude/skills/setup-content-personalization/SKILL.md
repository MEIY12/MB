---
name: setup-content-personalization
description: Provision Contentful Personalization (Ninetailed) for this project's space via the Management API — installs the marketplace app, creates the Ninetailed data bucket, connects it to this environment, and writes the resolved values into .env. Triggers on "set up personalization", "set up content personalization", "provision ninetailed", "enable contentful personalization", "configure data bucket".
---

# Setup Content Personalization

Automates the CMS-side provisioning that Contentful's **Apps → Marketplace** UI and Ninetailed's own setup screen otherwise have you click through by hand: installing the Contentful Personalization app and wiring this space up to a Ninetailed data bucket.

This is narrowly about provisioning, not implementation — for building or debugging the personalization SDK in code, use `.agents/skills/contentful-personalization` instead.

## What it does

Runs `.claude/skills/setup-content-personalization/setup-content-personalization.ts`, which:

1. Installs the Contentful Personalization marketplace app into this space/environment via the Contentful Management API (CMA).
2. Resolves the Ninetailed organization tied to `CONTENTFUL_ORG_ID`.
3. Creates (or reuses) a Ninetailed data bucket named and slugged after this space.
4. Connects this space/environment to that data bucket.
5. Writes `ENABLE_CONTENTFUL_P13N=true` into your local `.env`, replacing only that line. The Optimization SDK reuses your existing `CONTENTFUL_SPACE_ID`/`CONTENTFUL_ENVIRONMENT_ID` — nothing else to write.

Safe to re-run any time — it finds the already-installed app, the already-existing data bucket, and the already-existing connection, and rewrites `.env` with the same value.

Unlike `setup-content-preview`, which only makes API calls, this script also edits your local `.env` file directly — it upserts one key in place and does not touch anything else in the file.

## Prerequisites

`.env` must have:

- `CONTENTFUL_ORG_ID`
- `CONTENTFUL_SPACE_ID`
- `CONTENTFUL_ENVIRONMENT_ID` (optional, defaults to `master`)
- `CONTENTFUL_MANAGEMENT_API_TOKEN`

## Usage

```
bun run .claude/skills/setup-content-personalization/setup-content-personalization.ts
```

After it finishes, restart `bun run dev` — Next.js does not hot-reload `.env` changes into an already-running dev server.
