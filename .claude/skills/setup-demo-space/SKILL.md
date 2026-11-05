---
name: setup-demo-space
description: Orchestrates full space setup for a new project-kernel fork — creates or reuses a Contentful space, imports the content model, and runs apps/timeline/preview/personalization/workflow setup, asking all required questions up front. Triggers on "set up this project", "provision this demo", "bootstrap this space", "run full setup", "set up everything".
---

# Setup Demo Space

Runs the full space-provisioning chain for a new fork of this project, end to end, with no prompts once it starts. This is an orchestrator over the other setup skills — it does not duplicate their logic, it just sequences them. This is the intended entry point for setting up a freshly forked copy of this repo — someone can run this skill as their only setup step after `bun install`.

## Step 0: Ensure `.env` exists

Check for a `.env` file in the repo root. If it doesn't exist, create it from the template: `cp .env.example .env`.

## Step 1: Get org ID + CMA token, ask everything else up front

Check `.env` for `CONTENTFUL_ORG_ID` and `CONTENTFUL_MANAGEMENT_API_TOKEN`. If either is missing or empty, ask the user for them directly (plain question, not a multiple-choice — these are pasted values, not a choice from a list):

- **Org ID** — found in Contentful at Organization settings → General settings.
- **Management API token (CMA token)** — created at Organization settings → CMA tokens (personal access token) or Space settings → API keys → Content management tokens.

Write both into `.env` once provided (upsert the two lines, same pattern the other skills' scripts use — leave everything else in the file untouched).

Then, in the same up-front round — ask all of the below together (e.g. via `AskUserQuestion`) before starting any command. Do not ask anything else mid-run — once these are answered, run to completion unattended.

1. **Space:** Check `.env` for an existing `CONTENTFUL_SPACE_ID`.
   - If set, ask: reuse this space, or create a new one?
   - If creating new (or none is set), ask for a space name.
2. **Content:** Content model only, or content model + example content? (Maps to `--content-model-only`.)
3. **Personalization:** Set up Contentful Personalization (Ninetailed) too? (yes/no — apps, timeline and preview below always run; workflow is asked separately.)
4. **Content workflow:** Set up a content review workflow too? (yes/no.) If yes, in the same round:
   - Which content types should it apply to? Read `setup/content-setup.json`'s `contentTypes[]` (id + name) and ask via multi-select, with "All content types" as the default option.
   - Keep the default steps (In Progress → Needs Review → Ready to Publish — "Needs Review" gets an auto-assigned task notification) or supply a custom ordered, comma-separated list? (Plain question — this is free-form, not a fixed choice.)

## Step 2: Run, in this exact order, with no further prompts

1. **`create-space`** (`.claude/skills/create-space/create-space.ts --name="..."`) — skip entirely if reusing an existing space.
2. **`import-content-model`** (`.claude/skills/import-content-model/import-content-model.ts [--content-model-only]`) — must complete successfully before continuing. This step needs `contentful-cli` installed (`npm install -g contentful-cli`); if it's missing, the script will say so — surface that to the user and stop, since nothing after this step matters without content in the space.
3. Then, **sequentially, not in parallel** (none of these scripts have Contentful Management API rate-limit retry logic, so running them one at a time avoids 429s):
   - `setup-apps` (`.claude/skills/setup-apps/setup-apps.ts`)
   - `setup-content-timeline` (`.claude/skills/setup-content-timeline/setup-content-timeline.ts`)
   - `setup-content-preview` (`.claude/skills/setup-content-preview/setup-content-preview.ts`)
   - `setup-content-personalization` (`.claude/skills/setup-content-personalization/setup-content-personalization.ts`) — only if the user opted in.
   - `setup-content-workflow` (`.claude/skills/setup-content-workflow/setup-content-workflow.ts [--content-types=...] [--steps=...]`) — if the user opted in. If they **declined**, still run it with `--remove`: the imported content model can carry the Workflows sidebar widget, which would be broken without the app installed.

Run each step with `Bash`, exactly as a user would run it manually. If a step fails, keep going with the remaining independent steps (step 3's five scripts don't depend on each other) rather than aborting the whole run, but report the failure clearly.

## At the end

Lead with a link to the space: `https://app.contentful.com/spaces/{CONTENTFUL_SPACE_ID}/environments/master` (read the ID from `.env`). Then report a summary of what succeeded, failed, or was skipped (e.g. personalization skipped by choice, content workflow skipped by choice, or content-model-only chosen so no entries were imported). Remind the user to restart `bun run dev` if it was already running, since `.env` changes aren't hot-reloaded.

## Next steps (include in the final output)

End the final output with this block, so the user remembers the skill exists:

1. **Test:** open the space link above and check the content looks right, then run `bun run dev` and confirm the site loads.
2. **Then, to make the demo look like a live site:** run `/xerox-page <url>`. It imports that page's images into Contentful, applies its colors and a close Google Font, builds the page from existing components, and iterates on a pixel diff against localhost. Commit (or branch) first — it edits `globals.css`, `layout.tsx` and creates content in the space, so a clean tree makes the changes easy to keep or discard.

Only suggest `/xerox-page` — never start it unprompted. If the user comes back confirming the space and `bun run dev` work, remind them of it and ask for the URL.

## Running steps individually

Every step above is also a standalone skill — a user can invoke `create-space`, `import-content-model`, `setup-apps`, `setup-content-timeline`, `setup-content-preview`, `setup-content-personalization`, or `setup-content-workflow` directly without going through this orchestrator.
