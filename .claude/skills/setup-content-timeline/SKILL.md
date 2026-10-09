---
name: setup-content-timeline
description: Enable Contentful's Timeline feature (scheduled Releases + Timeline preview) for this project's space via the Management API. Triggers on "set up timeline", "enable timeline", "enable content timeline", "provision timeline", "turn on scheduled releases".
---

# Setup Content Timeline

Automates the one setting Contentful's **Settings → Timeline** UI otherwise has you click through by hand: turning on Timeline for this space/environment so editors can schedule Releases and preview them via the `?timeline=` token (see `docs/contentful/content-preview.md`).

This only flips a space-level UI Config flag — it does not create any Releases or content. Pairing it with actual scheduled content (e.g. syncing Releases from another space) is out of scope for this skill.

## What it does

Runs `.claude/skills/setup-content-timeline/setup-content-timeline.ts`, which:

1. Fetches the space/environment's current UI Config via the Contentful Management API (CMA).
2. Merges in `timeline: { mode: "timeline", timelineConfig: { entityScheduling: "enabled" } }`, preserving every other existing UI Config field.
3. PUTs the updated config back, versioned via `X-Contentful-Version`.

Safe to re-run any time — re-enabling an already-enabled Timeline is a no-op PUT with the same payload.

## Known gotcha: fresh environments

On a just-created space/environment (e.g. immediately after `create-space`), the CMA 404s on `GET .../ui_config` with `"UIConfig does not exist"` — nothing creates it lazily. The script treats that 404 as "no config yet" and creates it with a versionless `PUT`. No retries or waiting needed.

## Prerequisites

`.env` must have:

- `CONTENTFUL_SPACE_ID`
- `CONTENTFUL_ENVIRONMENT_ID` (optional, defaults to `master`)
- `CONTENTFUL_MANAGEMENT_API_TOKEN`

## Usage

```
bun run .claude/skills/setup-content-timeline/setup-content-timeline.ts
```

After it finishes, Timeline is available immediately in the Contentful web app for this space/environment — no restart of `bun run dev` needed, since this doesn't touch `.env`.

## Related

- [`docs/contentful/content-preview.md`](../../../docs/contentful/content-preview.md) — how `?timeline=` flows through `/api/enable-draft` into a scoped Preview API client (`lib/contentful/client.ts`).
