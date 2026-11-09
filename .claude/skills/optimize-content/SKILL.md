---
name: optimize-content
description: Creates and troubleshoots Contentful Personalization content (nt_experience, nt_audience, nt_experiences) for components — personalizations for an audience and A/B tests — using a plan, draft, audit, publish protocol. Triggers on "personalize this banner", "create an A/B test", "optimize this component", "create an audience", "add an experience", "nt_experiences", "personalization isn't showing", "variant not showing", "audit my experience".
---

# Optimize Content

Builds the CMS content behind Contentful Personalization (Ninetailed): audiences, experiences, variants, and the `nt_experiences` link on a baseline component. The Personalization App wizard normally writes this JSON. Hand-writing it wrong is often unrecoverable (the user has to delete content and start over), so this skill never improvises JSON: it uses verified templates, scripts for writes, and an audit before anything is published.

Read first: [`references/data-model.md`](./references/data-model.md) (shapes, rules, publish order). For problems: [`references/troubleshooting.md`](./references/troubleshooting.md). Plan file format: [`references/plan-format.md`](./references/plan-format.md).

For SDK/provider/code problems, hand off to the plugin's `contentful-personalization` skill. This skill is content only.

## Hard rules

1. **Never personalize a page.** Only components placed in a page. Refuse any baseline whose content type has a `slug` field and explain: optimization swaps what renders *inside* a page; swapping a page breaks routing, metadata and URLs. Suggest the banner/CTA/collection on that page instead.
2. The baseline's content type needs an `nt_experiences` field. If a slug-less type lacks it, offer to add it (see data-model.md) and wait for a yes. Never add it silently, never to a type with a slug.
3. **Always recommend "All Visitors."** Find it by its rules (`references/rules-all-visitors.json`: the page-any-URL and/or track-any rule), not by name. List audiences with the MCP and compare `nt_rules`. If none exists, recommend creating it as part of the plan. Default for A/B tests.
4. IDs: `nt_experience_id` = the experience's own `sys.id`; `nt_audience_id` = the audience's own `sys.id`. The script sets both. Never hand-type them.
5. Values are keyed under the space's default locale. `nt_name` is unique.
6. Variants never carry `nt_experiences`.
7. Never edit `setup/content-setup.json`.

## Scope

In: `nt_personalization` (one audience, one variant) and `nt_experiment` (A/B, one baseline + one or more variants, even split). Audiences: All Visitors, page count (returning visitor), and any rule type that has a template in `references/`. Templates exist for page count, page URL, UTM campaign name, location, device and traits (see `references/`); for any rule type without one, send the user to the Personalization App wizard to build that audience, then link it by ID.
Out: custom traffic splits, goals/primary metrics, multiple components per experience. Say so and offer the wizard.

## Workflow: create

Ask **one question at a time**, with a recommended answer. Define any CS term in a clause the first time (the user is a frontend/CSS person).

1. **Baseline.** Which component, on which page? Run `bun run .claude/skills/optimize-content/scripts/find-baseline.ts <page-slug>` to list the page's components and the experiences (with audiences) already on each. Check rules 1 and 2. If the baseline already has experiences, tell the user and ask in step 3 whether the new one should win ties (`"priority": "first"`; first match wins, see data-model.md).
2. **Goal.** Personalize for an audience, or A/B test? Recommend by their description.
3. **Audience.** Recommend All Visitors first (rule 3). For a specific audience, use an existing one (list `nt_audience` entries) or a templated rule type.
4. **Variants.** Does each variant use the same content type, a different one, or an existing entry? What changes (copy, image, CTA)? Draft the copy and let them edit. If a variant needs a CTA button, add a `linkEntries` item to the plan instead of creating the `link` entry by hand. Every created variant needs its own `internalName` (plain descriptor, e.g. "Hero Banner – Loyal Customers").
5. **Plan + dry run.** Write the plan file ([`plan-format.md`](./references/plan-format.md)) and run it with `--dry-run`. It writes nothing; it checks everything that could stop a create or publish (baseline is a published component, targets exist and are published, `nt_name` is unique) and prints what would be created. Show the user the entries in plain terms (names, audience rule, variant copy, link target, resulting order on the baseline) and report anything unverified. Wait until the user says the content is good.
   ```
   bun run .claude/skills/optimize-content/scripts/apply-plan.ts <plan.json> --dry-run
   ```
6. **Apply.** On that yes, one command creates the drafts, audits them, then publishes in order (audience, link entries, variants, experience, baseline) and logs to `.optimize/` at the repo root (gitignored):
   ```
   bun run .claude/skills/optimize-content/scripts/apply-plan.ts <plan.json>
   ```
   If the audit or any step fails it stops before publishing; offer `--rollback .optimize/<log>.json`, which puts everything back to how it was before the run (created entries removed, the baseline's `nt_experiences` restored).
7. **Verify.** Tell the user how to see it: open the page, use the preview panel (`docs/patterns/optimization.md`), and if the profile request 404s clear localhost cookies and localStorage.

If the script can't run (no token in `.env`), fall back to the MCP (`create_entry`, `update_entry`, `publish_entry`) following the same order and shapes, and run the audit afterwards.

## Workflow: troubleshoot

Follow [`references/troubleshooting.md`](./references/troubleshooting.md): audit first, fix with confirmation, then the runtime table. Before changing a published experience show the user the diff.

```
bun run .claude/skills/optimize-content/scripts/audit-experience.ts <experienceId>
```

## Safety

- Drafts before publishes; never publish an audit-failing experience.
- The script refuses a baseline with unpublished edits (publishing would ship someone's unfinished work).
- Don't delete or unpublish existing experiences, audiences or variants unless the user asks, and only after naming what will be removed.
- Rollback only touches entries recorded in that run's log.
