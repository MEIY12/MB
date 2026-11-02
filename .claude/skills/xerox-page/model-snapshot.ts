/**
 * Model Snapshot Script
 *
 * Compact view of the content model, so you never have to read a full `get_content_type` dump
 * (each one is thousands of tokens) or trust docs that may be stale. Three sources of truth:
 *
 *   default   the SEED model in setup/content-setup.json (what a fresh space starts with)
 *   --live    the model in the connected space (CMA read; needs .env)
 *   --diff    live vs seed: every field, cap, enum value and link target this space has ADDED or
 *             CHANGED since seeding. That list is the "demo additions" and the only thing that
 *             belongs in docs as a model change.
 *
 * Fields print as  id[*]:type[<Link>][→Entry][≤max][ {enum|values}][ [linkable,types]]
 * (`*` = required). nt_* (personalization) types are hidden unless --all.
 *
 *   --type <id>    only that content type
 *   --json <id>    print that type's LIVE `fields` array as JSON, ready to paste into the Contentful
 *                  MCP `update_content_type` (it REPLACES the whole array: send every field, plus
 *                  your edit). Keeps only what the API needs (no disabled/omitted noise).
 *
 * Usage:
 *   bun run .claude/skills/xerox-page/model-snapshot.ts [--live | --diff] [--type collection] [--all]
 *   bun run .claude/skills/xerox-page/model-snapshot.ts --json collection
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

type Validation = {
  size?: { min?: number; max?: number };
  in?: (string | number)[];
  linkContentType?: string[];
  unique?: boolean;
  [k: string]: unknown;
};
type Field = {
  id: string;
  name: string;
  type: string;
  required?: boolean;
  localized?: boolean;
  linkType?: string;
  validations?: Validation[];
  items?: { type: string; linkType?: string; validations?: Validation[] };
  defaultValue?: unknown;
  disabled?: boolean;
  omitted?: boolean;
};
type ContentType = { sys: { id: string }; name: string; fields: Field[] };

const args = process.argv.slice(2);
const has = (f: string) => args.includes(`--${f}`);
const val = (f: string) => {
  const i = args.indexOf(`--${f}`);
  return i >= 0 ? args[i + 1] : undefined;
};

function seedTypes(): ContentType[] {
  const path = join(import.meta.dir, "../../../setup/content-setup.json");
  return (JSON.parse(readFileSync(path, "utf8")) as { contentTypes: ContentType[] }).contentTypes;
}

async function liveTypes(): Promise<ContentType[]> {
  const { cma } = await import("./lib/cma");
  const out: ContentType[] = [];
  for (let skip = 0; ; skip += 100) {
    const page = await cma<{ items: ContentType[]; total: number }>(
      `/content_types?limit=100&skip=${skip}`
    );
    out.push(...(page?.items ?? []));
    if (!page || out.length >= page.total) break;
  }
  return out;
}

function desc(f: Field): string {
  const all = [...(f.validations ?? []), ...(f.items?.validations ?? [])];
  const size = all.find((v) => v.size)?.size;
  const enums = all.find((v) => v.in)?.in;
  const links = all.find((v) => v.linkContentType)?.linkContentType;
  const kind =
    f.type === "Array"
      ? `Array<${f.items?.type === "Link" ? f.items.linkType : f.items?.type}>`
      : f.linkType
        ? `Link→${f.linkType}`
        : f.type;
  return (
    `${f.id}${f.required ? "*" : ""}:${kind}` +
    (size ? `≤${size.max ?? `min ${size.min}`}` : "") +
    (enums ? ` {${enums.join("|")}}` : "") +
    (links ? ` [${links.join(",")}]` : "")
  );
}

const keep = (t: ContentType) => has("all") || !t.sys.id.startsWith("nt_");
const wanted = (t: ContentType) => !val("type") || t.sys.id === val("type");

if (has("json")) {
  const id = val("json");
  const t = (await liveTypes()).find((x) => x.sys.id === id);
  if (!t) {
    console.error(`No content type "${id}" in the live space.`);
    process.exit(1);
  }
  const clean = t.fields.map((f) => {
    const o: Record<string, unknown> = {
      id: f.id,
      name: f.name,
      type: f.type,
      required: !!f.required,
      localized: !!f.localized,
    };
    if (f.linkType) o.linkType = f.linkType;
    if (f.validations?.length) o.validations = f.validations;
    if (f.items) {
      o.items = { type: f.items.type } as Record<string, unknown>;
      if (f.items.linkType) (o.items as Record<string, unknown>).linkType = f.items.linkType;
      if (f.items.validations?.length)
        (o.items as Record<string, unknown>).validations = f.items.validations;
    }
    if (f.defaultValue) o.defaultValue = f.defaultValue;
    return o;
  });
  console.log(JSON.stringify(clean));
  process.exit(0);
}

const seed = seedTypes().filter(keep).filter(wanted);

if (has("diff")) {
  const live = (await liveTypes()).filter(keep).filter(wanted);
  const seedById = new Map(seed.map((t) => [t.sys.id, t]));
  const lines: string[] = [];
  for (const t of live) {
    const s = seedById.get(t.sys.id);
    if (!s) {
      lines.push(`+ type ${t.sys.id} (not in the seed)`);
      continue;
    }
    const sf = new Map(s.fields.map((f) => [f.id, f]));
    const lf = new Map(t.fields.map((f) => [f.id, f]));
    for (const f of t.fields) {
      const before = sf.get(f.id);
      if (!before) lines.push(`+ ${t.sys.id}.${desc(f)}`);
      else if (desc(before) !== desc(f))
        lines.push(`~ ${t.sys.id}.${f.id}\n    seed: ${desc(before)}\n    live: ${desc(f)}`);
    }
    for (const f of s.fields) if (!lf.has(f.id)) lines.push(`- ${t.sys.id}.${f.id} (removed)`);
  }
  for (const s of seed)
    if (!live.some((t) => t.sys.id === s.sys.id)) lines.push(`- type ${s.sys.id} (removed)`);
  console.log(
    lines.length
      ? `Live space differs from the seed (setup/content-setup.json) by:\n${lines.join("\n")}`
      : "Live space matches the seed model."
  );
  process.exit(0);
}

const types = has("live") ? (await liveTypes()).filter(keep).filter(wanted) : seed;
console.log(
  `# ${has("live") ? "LIVE space" : "SEED (setup/content-setup.json)"} - ${types.length} types`
);
for (const t of types) {
  console.log(`\n${t.sys.id}  (${t.name})`);
  for (const f of t.fields)
    console.log(`  ${desc(f)}${f.disabled || f.omitted ? "  (disabled)" : ""}`);
}
