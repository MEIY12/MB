---
name: setup-content-workflow
description: Provision a Contentful content-review Workflow for this project's space via the Management API — installs the Workflows app and creates (or updates) a "Content Review" workflow definition, with configurable steps and content-type scope. Triggers on "set up a workflow", "enable content workflows", "set up a content review workflow", "configure approval workflow", "provision workflow".
---

# Setup Content Workflow

Automates the CMS-side provisioning that Contentful's **Settings → Workflows**
UI otherwise has you click through by hand: installing the Workflows app and
creating a "Content Review" workflow definition.

## What it does

Runs `.claude/skills/setup-content-workflow/setup-content-workflow.ts`, which:

1. Installs the **Workflows** app (`IzXGEKn1YcF831Z2r6TtN`) — idempotent PUT.
2. Resolves the content types the workflow applies to (`--content-types`, or
   all content types in the space/environment if omitted).
3. Resolves the ordered step list (`--steps`, or the default
   **In Progress → Needs Review → Ready to Publish**). Whichever step is
   named exactly `"Needs Review"` (case-insensitive — so this still applies
   if you keep that name in a custom list) automatically gets a `task`
   action assigned to the CMA token's own user (`GET /users/me`), so an
   entry landing on that step creates a Contentful task. Any other step
   gets no actions.
   Each step also gets a color (`cf-color-1`…`cf-color-6` annotations) by
   position, cycling past six steps.
4. Creates the `"Content Review"` workflow definition, or — if one by that
   name already exists — updates its steps and `appliesTo` in place
   (existing steps are matched by name so their ids, and any entries sitting
   on them, are kept).
5. Reconciles the **Workflows sidebar widget** with the scope: added to the
   sidebar of every in-scope content type that lacks it, removed from every
   other content type. `setup/content-setup.json` may already carry the
   widget on all types (it's exported from the source space), so with "All
   content types" this usually changes nothing; with a subset it trims the
   rest.

Safe to re-run: the app install is an idempotent PUT, the workflow
definition is looked up by name and updated rather than duplicated, and the
sidebar step only writes content types that need to change.

## Opting out

`--remove` skips the app install and workflow entirely and just strips the
Workflows widget from every content type's sidebar. `setup-demo-space` runs
this when the user declines a workflow, because the imported content model
may reference the widget for an app that was never installed.

## Choosing content types and steps

This skill is **optional** and its scope is meant to be decided by the
person running it, not assumed. Before running the script:

1. Read `setup/content-setup.json`'s top-level `contentTypes[]` array
   (each entry's `sys.id` and `name`) to get the live list of content types
   in this project — read-only, never edit this file.
2. Ask the user (e.g. via `AskUserQuestion`, multi-select) which content
   types the workflow should apply to, with **"All content types"** as the
   first/default option.
3. Ask the user (plain question — this is an ordered, free-form list, not a
   fixed set of choices) whether to keep the default steps —
   **In Progress → Needs Review → Ready to Publish** — or supply their own
   ordered, comma-separated list. Mention that a step named "Needs Review"
   automatically gets a task notification assigned to them.
4. Run the script with the resolved flags — `--content-types=<ids>` (omit
   for "All") and `--steps=<names>` (omit for the default).

## Prerequisites

`.env` must have:

- `CONTENTFUL_SPACE_ID`
- `CONTENTFUL_ENVIRONMENT_ID` (optional, defaults to `master`)
- `CONTENTFUL_MANAGEMENT_API_TOKEN`

## Usage

```
# Default: all content types, default 3-step workflow
bun run .claude/skills/setup-content-workflow/setup-content-workflow.ts

# Scope to specific content types
bun run .claude/skills/setup-content-workflow/setup-content-workflow.ts --content-types=blogPost,caseStudy

# Custom steps (no task action attached — no step is named "Needs Review")
bun run .claude/skills/setup-content-workflow/setup-content-workflow.ts --steps="Draft Review,Legal Sign-off,Ready to Publish"

# Opt out: remove the widget from all sidebars, create nothing
bun run .claude/skills/setup-content-workflow/setup-content-workflow.ts --remove

# Both
bun run .claude/skills/setup-content-workflow/setup-content-workflow.ts --content-types=blogPost --steps="In Progress,Needs Review,Ready to Publish"
```
