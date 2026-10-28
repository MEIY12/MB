---
name: setup-apps
description: Installs the marketplace apps this project needs (Phosphor Icon, Color Picker, Image Focal Point, Theme Config, Tasks, Operating Hours) into this project's space via the Management API. Triggers on "set up apps", "install apps", "provision apps".
---

# Setup Apps

Automates the CMS-side provisioning that Contentful's **Apps → Marketplace** UI otherwise has you click through by hand: installing the marketplace apps this project's demos rely on.

## What it does

Runs `.claude/skills/setup-apps/setup-apps.ts`, which installs (idempotent PUT via the Management API):

1. **Phosphor Icon** (`mTgsS49vytEQZvNWn2hXO`) — attached to `navigationItem.icon`
2. **Color Picker** (`4Vy3oAINwRgnxakoTz06tG`) — default Black/White theme
3. **Image Focal Point** (`342Q2DqCjmsdN5BJCEPkrJ`) — no config
4. **Theme Config** (`2ODNwxJF7SfcvZrOcZCb3D`) — field editor for `banner.contentPosition`, no config
5. **Tasks** (`7CPoljE4C0HpsVZ7a7HrZG`) — sidebar widget on every content type, no config
6. **Operating Hours** (`5fz65P27iDtUFLF3LQwOdW`) — attached to `location.operatingHours`, Mon–Fri 9–5 default

Safe to re-run — every install is an idempotent PUT.

## Prerequisites

`.env` must have:

- `CONTENTFUL_SPACE_ID`
- `CONTENTFUL_ENVIRONMENT_ID` (optional, defaults to `master`)
- `CONTENTFUL_MANAGEMENT_API_TOKEN`

## Usage

```
bun run .claude/skills/setup-apps/setup-apps.ts
```
