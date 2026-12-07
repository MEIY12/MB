/**
 * optimize-content — audit an nt_experience (read-only)
 *
 * Checks that an experience's content wiring is internally consistent. Most
 * "personalization isn't working" reports are content mistakes, not code bugs,
 * so run this first. Makes GET requests only.
 *
 * Usage:
 *   bun run .claude/skills/optimize-content/scripts/audit-experience.ts <experienceId> [--space <id>] [--env <id>] [--allow-draft]
 *
 * --allow-draft skips the "published" checks (used by apply-plan.ts before publishing).
 * Exit code 1 if any check fails.
 */
import {
  type CmaEntry,
  type Link,
  type Target,
  cma,
  fail,
  findEntry,
  flag,
  isPublished,
  resolveTarget,
  val,
} from "./lib";

export type Check = { ok: boolean; name: string; detail?: string };

type Component = { baseline: { id: string }; variants: { id: string }[] };
type Config = { distribution?: number[]; components?: Component[] };

/** Runs every check; never throws on missing entries — a missing link is a failed check. */
export async function auditExperience(
  t: Target,
  experienceId: string,
  allowDraft = false
): Promise<Check[]> {
  const checks: Check[] = [];
  const add = (ok: boolean, name: string, detail?: string) => checks.push({ ok, name, detail });
  const L = t.locale;

  const exp = await findEntry(t, experienceId);
  if (!exp || exp.sys.contentType.sys.id !== "nt_experience") {
    add(false, "experience entry exists and is an nt_experience", experienceId);
    return checks;
  }

  add(
    val(exp, "nt_experience_id", L) === exp.sys.id,
    "nt_experience_id equals the entry's sys.id",
    String(val(exp, "nt_experience_id", L))
  );
  add(!!val(exp, "nt_name", L), "nt_name is set");
  if (!allowDraft) add(isPublished(exp), "experience is published (no unpublished changes)");

  // --- nt_config <-> nt_variants <-> baseline ---------------------------------
  const config = val<Config>(exp, "nt_config", L);
  const component = config?.components?.[0];
  const configVariantIds = component?.variants?.map((v) => v.id) ?? [];
  const linkedVariantIds = (val<Link[]>(exp, "nt_variants", L) ?? []).map((l) => l.sys.id);
  add(config?.components?.length === 1, "nt_config has exactly one component (v1 scope)");
  add(
    JSON.stringify([...configVariantIds].sort()) === JSON.stringify([...linkedVariantIds].sort()) &&
      configVariantIds.length > 0,
    "nt_config variant IDs match nt_variants links",
    `config=${configVariantIds} links=${linkedVariantIds}`
  );
  add(
    config?.distribution?.length === configVariantIds.length + 1,
    "distribution has one slot for the baseline plus one per variant",
    `distribution=${JSON.stringify(config?.distribution)}`
  );
  const sum = (config?.distribution ?? []).reduce((a, b) => a + b, 0);
  add(Math.abs(sum - 1) < 1e-6, "distribution sums to 1", String(sum));

  // --- baseline ----------------------------------------------------------------
  const baselineId = component?.baseline?.id;
  const baseline = baselineId ? await findEntry(t, baselineId) : null;
  add(!!baseline, "baseline entry exists", baselineId);
  if (baseline) {
    const links = (val<Link[]>(baseline, "nt_experiences", L) ?? []).map((l) => l.sys.id);
    add(links.includes(exp.sys.id), "baseline lists this experience in nt_experiences");
    add(!("slug" in baseline.fields), "baseline is a component, not a page (no slug field)");
    if (!allowDraft) add(isPublished(baseline), "baseline is published (no unpublished changes)");
  }

  // --- variants ----------------------------------------------------------------
  for (const id of linkedVariantIds) {
    const v = await findEntry(t, id);
    add(!!v, `variant ${id} exists`);
    if (!v) continue;
    add(!v.fields.nt_experiences, `variant ${id} carries no nt_experiences`);
    if (!allowDraft) add(isPublished(v), `variant ${id} is published`);
  }

  // --- audience ----------------------------------------------------------------
  const audienceId = val<Link>(exp, "nt_audience", L)?.sys.id;
  const audience = audienceId ? await findEntry(t, audienceId) : null;
  add(!!audience, "nt_audience links to an existing audience", audienceId);
  if (audience) {
    add(
      val(audience, "nt_audience_id", L) === audience.sys.id,
      "nt_audience_id equals the audience's sys.id"
    );
    add(!!val(audience, "nt_rules", L), "audience has nt_rules");
    if (!allowDraft) add(isPublished(audience), "audience is published");
  }

  // --- nt_name unique ----------------------------------------------------------
  const name = val<string>(exp, "nt_name", L);
  const dupes = await cma<{ items: CmaEntry[] }>(
    t,
    `/entries?content_type=nt_experience&fields.nt_name.${L}=${encodeURIComponent(name ?? "")}`
  );
  add(dupes.items.length === 1, "nt_name is unique among experiences", name);

  return checks;
}

export function printChecks(checks: Check[]) {
  for (const c of checks) {
    console.log(`${c.ok ? "✔" : "✖"} ${c.name}${!c.ok && c.detail ? `  (${c.detail})` : ""}`);
  }
  const failed = checks.filter((c) => !c.ok).length;
  console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
  return failed;
}

// Run as a CLI only when executed directly (apply-plan.ts imports the functions above).
if (import.meta.main) {
  const id = process.argv[2];
  if (!id || id.startsWith("--"))
    fail("Usage: audit-experience.ts <experienceId> [--space <id>] [--allow-draft]");
  const t = await resolveTarget();
  const failed = printChecks(await auditExperience(t, id, flag("allow-draft") === "true"));
  process.exit(failed ? 1 : 0);
}
