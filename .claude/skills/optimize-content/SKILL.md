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

In: `nt_personalization` (one audience, one variant) and `nt_experiment` (A/B, one baseline + one or more variants, even split). Audiences: All Visitors, page count (returning visitor), and any rule type that has a template in `references/`. Location, device, UTM and traits need templates captured from a wizard-made example first; without one, send the user to the Personalization App wizard to build that audience, then link it by ID.
Out: custom traffic splits, goals/primary metrics, multiple components per experience. Say so and offer the wizard.

## Workflow: create

Ask **one question at a time**, with a recommended answer. Define any CS term in a clause the first time (the user is a frontend/CSS person).

1. **Baseline.** Which component, on which page? Look it up with the MCP (`search_entries`, `get_entry`). Check rules 1 and 2.
2. **Goal.** Personalize for an audience, or A/B test? Recommend by their description.
3. **Audience.** Recommend All Visitors first (rule 3). For a specific audience, use an existing one (list `nt_audience` entries) or a templated rule type.
4. **Variants.** Does each variant use the same content type, a different one, or an existing entry? What changes (copy, image, CTA)? Draft the copy and let them edit. Every created variant needs its own `internalName` (plain descriptor, e.g. "Hero Banner – Loyal Customers").
5. **Plan.** Write the plan file ([`plan-format.md`](./references/plan-format.md)), run `--dry-run`, and show the user the entries and JSON it would create. Get an explicit yes. Report anything unverified (see data-model.md: A/B `traffic`).
6. **Apply.**
   ```
   bun run .claude/skills/optimize-content/scripts/apply-plan.ts <plan.json> --dry-run
   bun run .claude/skills/optimize-content/scripts/apply-plan.ts <plan.json>
   ```
   The script drafts everything, links the baseline last, audits the drafts, then publishes in order (audience, variants, experience, baseline) and logs to `runs/`. If the audit or any step fails it stops; offer `--rollback runs/<log>.json` and explain what it removes.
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
