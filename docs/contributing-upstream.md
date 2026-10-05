# Contributing Back to project-kernel

You work in a **fork** (your own copy of this repo). The original repo is called **upstream**. When you build something in your fork that every future demo would want, send it upstream as a pull request (PR) so nobody has to rebuild it.

This page is about _contributing back_. For code style inside a PR, see [contributing.md](./contributing.md).

---

## Should this go upstream?

Ask: **"Would most demos need this, regardless of prospect?"**

| Send upstream                                                         | Keep in your fork                          |
| --------------------------------------------------------------------- | ------------------------------------------ |
| A new reusable component or layout (e.g. a timeline, a pricing table) | Prospect branding, colors, logos, copy     |
| A bug fix in the core (routing, queries, preview, rendering)          | Content specific to one prospect           |
| A missing field on an existing content type that any demo would use   | A content type only one demo will ever use |
| A doc or AGENTS.md correction                                         | Experiments you're not sure about yet      |

When unsure, open an issue upstream first and ask. It's cheaper than a rejected PR.

---

## Workflow

### 1. Add the upstream remote (once per fork)

```bash
git remote add upstream git@github.com:a3hill/project-kernel.git
git fetch upstream
```

### 2. Branch from upstream, not from your fork's `main`

Your fork's `main` is full of prospect-specific changes. Starting from it would drag those into the PR.

```bash
git fetch upstream
git switch -c feature/my-change upstream/main
```

### 3. Bring the change over

If you built it in your fork, copy only the relevant files onto the new branch. `git cherry-pick <sha>` (copies one commit onto another branch) works if the commit contains only the generic change. Otherwise, copy the files by hand and ask your AI agent to **strip anything prospect-specific**.

### 4. Make it meet the kernel's rules

Your AI agent reads [AGENTS.md](../AGENTS.md) automatically, but check these yourself:

- Follows the patterns in AGENTS.md (barrel imports, `ComponentResolver`, `ContentSlugPage`, no hand-built URLs, inspector-mode tags via `usePreviewProps`).
- Has the JSDoc header and section comments described in [contributing.md](./contributing.md). Don't delete existing comments.
- Registered in the component registry if it's a new component ([Adding Components](./components/adding-components.md)).
- No prospect names, logos, or copy. No `.env` values or tokens.
- `bun run validate` passes (lint, types, formatting).
- You ran it and looked at it (`bun run dev`). Say in the PR what you checked.

### 5. Open the PR against upstream `main`

Keep it to **one change per PR**. Small PRs get reviewed and merged faster. Fill in the PR template. Include a screenshot for anything visual.

---

## Changing the content model

This is the part that needs care. The content model lives in `setup/content-setup.json`, which is an _export_ of a Contentful space. **Do not edit that file in your PR.** It changes on every export (timestamps, versions, space IDs), so a diff of it can't be reviewed.

Instead, you describe the model change as a small **migration script** (a short JS file that says "add this field to this content type" using the `contentful-migration` library). The maintainer runs it, checks it, and re-exports `content-setup.json`.

### What to include in a model-changing PR

1. **Migration script** in `setup/migrations/` (create the folder if it doesn't exist), named `YYYY-MM-DD-short-description.js`.

   ```js
   // setup/migrations/2026-10-05-add-subtitle-to-blog-post.js
   module.exports = function (migration) {
     const blogPost = migration.editContentType("blogPost");
     blogPost.createField("subtitle").name("Subtitle").type("Symbol");
   };
   ```

   Your AI agent can write this; the `contentful-migration` skill covers the syntax. Test it against a **scratch environment** in your own space, not your demo's `master`:

   ```bash
   contentful space migration \
     --space-id $CONTENTFUL_SPACE_ID \
     --environment-id <scratch-env> \
     --management-token $CONTENTFUL_MANAGEMENT_API_TOKEN \
     setup/migrations/2026-10-05-add-subtitle-to-blog-post.js
   ```

2. **Regenerated types** for _only_ the content types you changed (`types/contentful/`). Run `bun run generate:types`, then **revert any file that isn't yours**. Your space has demo-specific types the kernel doesn't, and committing those would break upstream.

3. **The code that uses the change** (component, query, docs).

4. **Example content, if the component needs some to look right.** Don't edit the JSON. Describe it in the PR (what entries, what field values) and the maintainer will add it to the source space.

### What the maintainer does

1. Runs your migration against the source space.
2. Adds any example entries.
3. Re-exports `setup/content-setup.json` (steps in `.claude/skills/import-content-model/SKILL.md`).
4. Tests a fresh `setup-demo-space` run end to end.
5. Merges.

So yes, there is still a source space, but it belongs to the maintainer and contributors don't touch it. The migration script is the handoff format.

### Rules for model changes

- **Additive is easy; destructive is hard.** Adding a field or a new type is fine. Renaming or deleting a field breaks every existing fork's content, so discuss in an issue first.
- Don't make a new field `required` on an existing type. Existing entries would fail validation.
- Field IDs are permanent. Pick them carefully (camelCase, no prospect-specific naming).

---

## After your PR merges

Pull it back into your fork so you're not carrying a private copy:

```bash
git fetch upstream
git merge upstream/main
```

If you hit conflicts because your fork had its own version of the same change, keep upstream's and delete yours.

Already-created spaces don't get model changes automatically. Apply the migration script from `setup/migrations/` to your space with the command above.
