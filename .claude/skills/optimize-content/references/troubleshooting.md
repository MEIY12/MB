# Troubleshooting

Content is usually the problem when the code is set up correctly. Order of operations:

1. Run the audit: `bun run .claude/skills/optimize-content/scripts/audit-experience.ts <experienceId>` (add `--space <id>` to inspect another space). It is read-only.
2. Fix failures via MCP, one at a time, after showing the user the change. Never "fix" by deleting and recreating a published experience without asking.
3. If the audit passes, move to the runtime table.

**Before stating what an entry contains, re-fetch it.** Editors change entries while you work; a read from earlier in the session can be stale. Reading state is cheap, correcting a wrong claim isn't.

## Audit check → what it means

| Failed check                         | Usual cause / fix                                                        |
| ------------------------------------ | ------------------------------------------------------------------------ |
| `nt_experience_id` ≠ `sys.id`        | Entry was duplicated or hand-edited. Set it to the entry's own `sys.id`. |
| config variant IDs ≠ `nt_variants`   | Variant swapped in one place only. Make both lists identical.            |
| `distribution` length / sum          | Needs baseline slot + one per variant, summing to 1.                     |
| baseline doesn't list the experience | `nt_experiences` missing the link. Append it and republish the baseline. |
| baseline is a page (`slug`)          | Wrong target; move to a component on the page.                           |
| not published / unpublished edits    | Publish in order: audience, variants, experience, baseline.              |
| audience `nt_audience_id` ≠ `sys.id` | Audience duplicated. Fix the field.                                      |
| `nt_name` not unique                 | Rename.                                                                  |

## Runtime symptoms (content audit passes)

| Symptom                                                                   | Likely cause                                                                                                                                                     | Action                                                                                                                       |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Profile request to `experience.ninetailed.co/v3/spaces/…` returns **404** | Stale profile for this browser                                                                                                                                   | Clear cookies and localStorage for `localhost`, reload. (Product is adding a reset button to the preview widget.)            |
| Other errors from that endpoint (401/403/5xx)                             | Misconfiguration                                                                                                                                                 | Check `ENABLE_CONTENTFUL_P13N`, space/environment IDs and the data bucket. Re-run the `setup-content-personalization` skill. |
| Preview panel shows an **"All Visitors"** group you didn't create         | Not an audience entry: the panel's bucket for any experience with **no `nt_audience`**. Find it with `find-baseline.ts` ("audience: NONE") and set the audience. | Link the intended audience, republish the experience.                                                                        |
| Visitor matches two audiences, sees the wrong banner                      | Array order on the baseline: first match wins                                                                                                                    | Reorder `nt_experiences` on the baseline and republish it.                                                                   |
| Always sees baseline                                                      | Audience doesn't match this visitor, or experience not live                                                                                                      | Test with All Visitors; check the preview panel.                                                                             |
| Code-side problems (SDK, providers, hydration)                            | —                                                                                                                                                                | Hand off to the plugin's `contentful-personalization` skill (doctor / live-debug).                                           |
