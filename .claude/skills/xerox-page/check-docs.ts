/**
 * Check Docs Script
 *
 * Verifies the model facts in docs/contentful/choosing-content-types.md against the seed model
 * (setup/content-setup.json): the "Required fields" table, the "Field limits" table (character /
 * entry caps) and the required column of the "Type reference" table. Exits 1 and lists every
 * mismatch, so a stale claim (a field that doesn't exist, a cap that changed, a field that is no
 * longer required) is caught before it misleads the next build.
 *
 * Run it after editing that doc, and after the maintainer re-exports the seed.
 *
 *   bun run .claude/skills/xerox-page/check-docs.ts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

type Validation = { size?: { max?: number } };
type Field = {
  id: string;
  required?: boolean;
  validations?: Validation[];
  items?: { validations?: Validation[] };
};
type ContentType = { sys: { id: string }; fields: Field[] };

const root = join(import.meta.dir, "../../..");
const seed = (
  JSON.parse(readFileSync(join(root, "setup/content-setup.json"), "utf8")) as {
    contentTypes: ContentType[];
  }
).contentTypes.filter((t) => !t.sys.id.startsWith("nt_"));
const doc = readFileSync(join(root, "docs/contentful/choosing-content-types.md"), "utf8");
const byId = new Map(seed.map((t) => [t.sys.id, t]));

const problems: string[] = [];
const fail = (msg: string) => problems.push(msg);

/** Rows of the first markdown table under the heading that starts with `heading`. */
function table(heading: string): string[][] {
  const start = doc.indexOf(heading);
  if (start < 0) {
    fail(`doc has no section "${heading}"`);
    return [];
  }
  const rest = doc.slice(start + heading.length);
  const end = rest.search(/\n## /);
  const lines = (end < 0 ? rest : rest.slice(0, end)).split("\n").filter((l) => l.startsWith("|"));
  return lines
    .slice(2) // header + separator
    .map((l) =>
      l
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim())
    );
}
const ticks = (cell: string) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const cap = (f: Field | undefined) =>
  [...(f?.validations ?? []), ...(f?.items?.validations ?? [])].find((v) => v.size)?.size?.max;

// ---- Required fields table -------------------------------------------------------------------
const seedRequired = new Map(
  seed
    .map((t) => [t.sys.id, t.fields.filter((f) => f.required).map((f) => f.id)] as const)
    .filter(([, r]) => r.length)
);
const docRequired = new Map<string, string[]>();
for (const [type, req] of table("## Required fields and stubs"))
  docRequired.set(ticks(type)[0], ticks(req));
for (const [type, req] of seedRequired) {
  const claimed = docRequired.get(type);
  if (!claimed) fail(`required: seed says ${type} requires ${req.join(", ")}, doc table omits it`);
  else if ([...claimed].sort().join() !== [...req].sort().join())
    fail(`required: ${type} - doc ${claimed.join(", ")} vs seed ${req.join(", ")}`);
}
for (const [type, claimed] of docRequired)
  if (!seedRequired.has(type))
    fail(`required: doc says ${type} requires ${claimed.join(", ")}; seed requires nothing`);

// ---- Field limits table ----------------------------------------------------------------------
for (const [typeCell, fieldCell, capCell] of table("## Field limits")) {
  const type = ticks(typeCell)[0];
  const t = byId.get(type);
  if (!t) {
    fail(`limits: doc mentions unknown type ${type}`);
    continue;
  }
  const fields = ticks(fieldCell);
  const caps = capCell.split("/").map((c) => parseInt(c.match(/\d+/)?.[0] ?? "", 10));
  fields.forEach((fieldId, i) => {
    const f = t.fields.find((x) => x.id === fieldId);
    if (!f) return fail(`limits: ${type}.${fieldId} does not exist in the seed`);
    const claimed = caps.length === 1 ? caps[0] : caps[i];
    if (cap(f) !== claimed) fail(`limits: ${type}.${fieldId} - doc ${claimed} vs seed ${cap(f)}`);
  });
}

// ---- Type reference table (required column) --------------------------------------------------
for (const row of table("## Type reference")) {
  const type = ticks(row[0])[0];
  const t = byId.get(type);
  if (!t) continue;
  const claimed = ticks(row[2].replace(/\([^)]*\)/g, "")).filter((id) =>
    t.fields.some((f) => f.id === id)
  );
  const actual = t.fields.filter((f) => f.required).map((f) => f.id);
  if ([...claimed].sort().join() !== [...actual].sort().join())
    fail(
      `type reference: ${type} required - doc [${claimed.join(", ")}] vs seed [${actual.join(", ")}]`
    );
}

if (problems.length) {
  console.error(
    `docs/contentful/choosing-content-types.md disagrees with setup/content-setup.json:\n`
  );
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log("choosing-content-types.md matches setup/content-setup.json (required fields, caps).");
