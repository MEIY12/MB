/**
 * optimize-content — apply a confirmed plan
 *
 * Turns a user-confirmed plan JSON into Contentful entries, safely:
 *   1. validate   — read-only checks (baseline is a component, has nt_experiences, no stray edits)
 *   2. create     — audience / variants / experience as DRAFTS, then link the baseline last
 *   3. audit      — audit-experience checks on the drafts; stop (no publish) if any fail
 *   4. publish    — dependency order: audience, variants, experience, baseline
 * Every created/changed entry is logged to .optimize/<timestamp>.json so --rollback undoes exactly this run.
 *
 * Usage:
 *   bun run .claude/skills/optimize-content/scripts/apply-plan.ts <plan.json> [--dry-run] [--draft-only]
 *   bun run .claude/skills/optimize-content/scripts/apply-plan.ts --rollback <.optimize/log.json>
 *
 * Plan shape: see references/plan-format.md.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { auditExperience, printChecks } from "./audit-experience";
import {
  type CmaEntry,
  type Link,
  type Target,
  buildConfig,
  cma,
  fail,
  findEntry,
  flag,
  getEntry,
  isPublished,
  link,
  localize,
  newId,
  resolveTarget,
  val,
} from "./lib";

// =============================================================================
// Types
// =============================================================================

type AudiencePlan =
  | { existingId: string }
  | { create: { name: string; description?: string; rules?: unknown; rulesFile?: string } };

type VariantPlan =
  | { existingId: string }
  | { create: { contentType?: string; cloneBaseline?: boolean; fields: Record<string, unknown> } };

type Plan = {
  baselineId: string;
  experience: {
    type: "nt_personalization" | "nt_experiment";
    name: string;
    description?: string;
    traffic?: number;
  };
  audience: AudiencePlan;
  variants: VariantPlan[];
  /** Where the experience goes in the baseline's nt_experiences. The SDK uses the FIRST match, so "first" wins ties. Default "last". */
  priority?: "first" | "last";
  /** `link` entries (CTA buttons) created and published before the variants; reference them in variant fields as `{"$ref": "<ref>"}`. */
  linkEntries?: { ref: string; internalName: string; label: string; targetId: string }[];
};

/** What this run touched, in creation order — the rollback ledger. */
type RunLog = {
  target: Target;
  created: { id: string; contentType: string; published: boolean }[];
  baseline?: {
    id: string;
    linkId: string;
    hadPublished: boolean;
    published: boolean;
    before?: Link[];
  };
};

const SKILL_DIR = resolve(import.meta.dir, "..");

// =============================================================================
// Rollback
// =============================================================================

async function rollback(logPath: string) {
  const log = JSON.parse(readFileSync(logPath, "utf8")) as RunLog;
  const t = log.target;
  const L = t.locale;

  if (log.baseline) {
    const b = await getEntry(t, log.baseline.id);
    // Restore the list exactly as it was before this run (older logs lack `before`: just drop our link).
    const links =
      log.baseline.before ??
      (val<Link[]>(b, "nt_experiences", L) ?? []).filter((l) => l.sys.id !== log.baseline!.linkId);
    const fields = { ...b.fields };
    if (links.length) fields.nt_experiences = { [L]: links };
    else delete fields.nt_experiences;
    const updated = await cma<CmaEntry>(t, `/entries/${b.sys.id}`, {
      method: "PUT",
      version: b.sys.version,
      body: JSON.stringify({ fields }),
    });
    if (log.baseline.published) {
      await cma(t, `/entries/${b.sys.id}/published`, {
        method: "PUT",
        version: updated.sys.version,
      });
    }
    console.log(`↩ unlinked experience from baseline ${b.sys.id}`);
  }

  for (const c of [...log.created].reverse()) {
    const e = await findEntry(t, c.id);
    if (!e) continue;
    if (e.sys.publishedVersion !== undefined) {
      await cma(t, `/entries/${c.id}/published`, { method: "DELETE", version: e.sys.version });
    }
    const fresh = await getEntry(t, c.id);
    await cma(t, `/entries/${c.id}`, { method: "DELETE", version: fresh.sys.version });
    console.log(`↩ deleted ${c.contentType} ${c.id}`);
  }
}

// =============================================================================
// Main
// =============================================================================

const rollbackPath = flag("rollback");
if (rollbackPath) {
  await rollback(rollbackPath);
  process.exit(0);
}

const planPath = process.argv[2];
if (!planPath || planPath.startsWith("--"))
  fail("Usage: apply-plan.ts <plan.json> [--dry-run] [--draft-only]");
const plan = JSON.parse(readFileSync(planPath, "utf8")) as Plan;
const dryRun = flag("dry-run") === "true";
const draftOnly = flag("draft-only") === "true";

const t = await resolveTarget();
const L = t.locale;

// --- 1. validate (read-only) ---------------------------------------------------

const baseline = await findEntry(t, plan.baselineId);
if (!baseline) fail(`Baseline entry ${plan.baselineId} not found`);
const baselineType = baseline.sys.contentType.sys.id;

const ct = await cma<{ fields: { id: string }[] }>(t, `/content_types/${baselineType}`);
const ctFields = ct.fields.map((f) => f.id);
if (ctFields.includes("slug")) {
  fail(
    `"${baselineType}" has a slug field, so it is a page. Optimize a component placed on the page instead.`
  );
}
if (!ctFields.includes("nt_experiences")) {
  fail(
    `"${baselineType}" has no nt_experiences field. Add it to the content type first (the skill offers this).`
  );
}
if (baseline.sys.version !== (baseline.sys.publishedVersion ?? -1) + 1) {
  fail(
    "Baseline has unpublished changes (or was never published). Publishing it would ship someone's unfinished edits — publish or discard them first."
  );
}
if (plan.experience.type === "nt_personalization" && plan.variants.length !== 1) {
  fail("nt_personalization takes exactly one variant. Use nt_experiment for more.");
}
if (!plan.variants.length) fail("Plan has no variants");

const sameName = await cma<{ items: unknown[] }>(
  t,
  `/entries?content_type=nt_experience&fields.nt_name.${L}=${encodeURIComponent(plan.experience.name)}`
);
if (sameName.items.length)
  fail(`An experience named "${plan.experience.name}" already exists (nt_name must be unique)`);

for (const v of plan.variants) {
  if ("existingId" in v) {
    const e = await findEntry(t, v.existingId);
    if (!e) fail(`Variant entry ${v.existingId} not found`);
    if (e.fields.nt_experiences)
      fail(`Variant ${v.existingId} has nt_experiences; variants must not carry it`);
    if (!isPublished(e))
      fail(
        `Variant ${v.existingId} is not published (or has unpublished edits) — publish it first`
      );
  }
}
if ("existingId" in plan.audience) {
  const a = await findEntry(t, plan.audience.existingId);
  if (!a) fail(`Audience ${plan.audience.existingId} not found`);
  if (!isPublished(a))
    fail(`Audience ${plan.audience.existingId} is not published — publish it first`);
}

// --- build the operations --------------------------------------------------------

type Op = { id: string; contentType: string; fields: Record<string, unknown> };
const ops: Op[] = [];

let audienceId: string;
if ("existingId" in plan.audience) {
  audienceId = plan.audience.existingId;
} else {
  const a = plan.audience.create;
  audienceId = newId();
  const rules = a.rules ?? JSON.parse(readFileSync(resolve(SKILL_DIR, a.rulesFile ?? ""), "utf8"));
  ops.push({
    id: audienceId,
    contentType: "nt_audience",
    fields: localize(
      {
        nt_name: a.name,
        ...(a.description ? { nt_description: a.description } : {}),
        nt_rules: rules,
        nt_audience_id: audienceId, // always the entry's own sys.id
        nt_metadata: { type: "origin" },
      },
      L
    ),
  });
}

// Link entries first, so they publish before the variants that point at them.
const refIds: Record<string, string> = {};
for (const l of plan.linkEntries ?? []) {
  const target = await findEntry(t, l.targetId);
  if (!target) fail(`linkEntries "${l.ref}": target ${l.targetId} not found`);
  if (!isPublished(target)) fail(`linkEntries "${l.ref}": target ${l.targetId} is not published`);
  const id = newId();
  refIds[l.ref] = id;
  ops.push({
    id,
    contentType: "link",
    fields: localize(
      { internalName: l.internalName, label: l.label, internalTarget: link(l.targetId) },
      L
    ),
  });
}

/** Replaces `{"$ref": "x"}` anywhere in a value with a Link to the linkEntries entry "x". */
const resolveRefs = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(resolveRefs);
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (typeof o.$ref === "string") {
      if (!refIds[o.$ref]) fail(`Unknown $ref "${o.$ref}" — add it to linkEntries`);
      return link(refIds[o.$ref]);
    }
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, resolveRefs(x)]));
  }
  return v;
};

const variantIds: string[] = [];
for (const v of plan.variants) {
  if ("existingId" in v) {
    variantIds.push(v.existingId);
    continue;
  }
  const id = newId();
  variantIds.push(id);
  const contentType = v.create.contentType ?? baselineType;
  const base =
    contentType === baselineType && v.create.cloneBaseline !== false
      ? Object.fromEntries(Object.entries(baseline.fields).filter(([k]) => k !== "nt_experiences"))
      : {};
  ops.push({
    id,
    contentType,
    fields: { ...base, ...localize(resolveRefs(v.create.fields) as Record<string, unknown>, L) },
  });
}

const experienceId = newId();
const config = buildConfig(
  plan.experience.type,
  baseline.sys.id,
  variantIds,
  plan.experience.traffic
);
ops.push({
  id: experienceId,
  contentType: "nt_experience",
  fields: localize(
    {
      nt_name: plan.experience.name,
      ...(plan.experience.description ? { nt_description: plan.experience.description } : {}),
      nt_type: plan.experience.type,
      nt_config: config,
      nt_audience: link(audienceId),
      nt_variants: variantIds.map(link),
      nt_experience_id: experienceId, // always the entry's own sys.id
      nt_metadata: { type: "origin" },
    },
    L
  ),
});

if (dryRun) {
  console.log(`Dry run — target ${t.spaceId}/${t.environmentId} (${L}). Nothing written.\n`);
  for (const op of ops)
    console.log(`create ${op.contentType} ${op.id}\n${JSON.stringify(op.fields, null, 2)}\n`);
  console.log(
    `link ${experienceId} into ${baselineType} ${baseline.sys.id} nt_experiences (${plan.priority ?? "last"}; first match wins)`
  );
  const current = val<Link[]>(baseline, "nt_experiences", L) ?? [];
  console.log(
    `baseline's existing experiences: ${current.map((l) => l.sys.id).join(", ") || "none"}`
  );
  process.exit(0);
}

// --- 2. create drafts, link baseline last ------------------------------------------

const log: RunLog = { target: t, created: [] };
// Run logs are per-project working state, not skill code: .optimize/ at the repo root (gitignored), like .xerox/.
const RUNS_DIR = resolve(SKILL_DIR, "../../..", ".optimize");
mkdirSync(RUNS_DIR, { recursive: true });
const logPath = resolve(RUNS_DIR, `${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
const save = () => writeFileSync(logPath, JSON.stringify(log, null, 2));

try {
  for (const op of ops) {
    await cma(t, `/entries/${op.id}`, {
      method: "PUT",
      contentType: op.contentType,
      body: JSON.stringify({ fields: op.fields }),
    });
    log.created.push({ id: op.id, contentType: op.contentType, published: false });
    save();
    console.log(`+ drafted ${op.contentType} ${op.id}`);
  }

  const fresh = await getEntry(t, baseline.sys.id);
  const existing = val<Link[]>(fresh, "nt_experiences", L) ?? [];
  await cma(t, `/entries/${fresh.sys.id}`, {
    method: "PUT",
    version: fresh.sys.version,
    body: JSON.stringify({
      fields: {
        ...fresh.fields,
        nt_experiences: {
          [L]:
            plan.priority === "first"
              ? [link(experienceId), ...existing]
              : [...existing, link(experienceId)],
        },
      },
    }),
  });
  log.baseline = {
    id: fresh.sys.id,
    linkId: experienceId,
    hadPublished: true,
    published: false,
    before: existing,
  };
  save();
  console.log(`+ linked experience into baseline ${fresh.sys.id}`);

  // --- 3. audit the drafts ---------------------------------------------------------
  console.log("\nAudit (drafts):");
  if (printChecks(await auditExperience(t, experienceId, true))) {
    console.error(`\n✖ Audit failed — nothing published. Undo with: --rollback ${logPath}`);
    process.exit(1);
  }

  if (draftOnly) {
    console.log(`\nDrafts only. Undo: --rollback ${logPath}`);
    process.exit(0);
  }

  // --- 4. publish in dependency order -------------------------------------------------
  const order = [...ops.map((o) => o.id), baseline.sys.id];
  for (const id of order) {
    const e = await getEntry(t, id);
    await cma(t, `/entries/${id}/published`, { method: "PUT", version: e.sys.version });
    const c = log.created.find((x) => x.id === id);
    if (c) c.published = true;
    else if (log.baseline) log.baseline.published = true;
    save();
    console.log(`↑ published ${id}`);
  }
  console.log(`\n✔ Done. Experience ${experienceId}. Run log: ${logPath}`);
} catch (e) {
  save();
  console.error(
    `\n✖ ${e instanceof Error ? e.message : e}\nUndo this run with: --rollback ${logPath}`
  );
  process.exit(1);
}
