/**
 * Model Patch Script
 *
 * `update_content_type` REPLACES the whole `fields` array, so every edit means pasting the full
 * live array with one change in it, by hand, which is easy to get wrong (a dropped validation, a
 * field left out, an old copy). This prints the type's LIVE fields with your edits applied,
 * ready to paste into the Contentful MCP `update_content_type` `fields` argument. It only reads;
 * it never writes to the space (model changes go through the MCP, see SKILL.md).
 *
 *   --add-value <field> <value>       add a dropdown value to the field's `in` list
 *   --add-link <field> <type[,type]>  allow more content types in a Link / Array-of-Link field
 *   --set-max <field> <n>             set the max length (text) or max count (array) of a field
 *   --add-field '<json>'              append a new field ({id,name,type,required,localized,...})
 *
 * Edits apply in the order given; several can be combined in one run (one model round per type).
 * stdout is the JSON array; a summary of what changed goes to stderr.
 *
 * Usage:
 *   bun run .claude/skills/xerox-page/model-patch.ts collection \
 *     --add-value layout "Hero Carousel" --add-link items video,solution --set-max items 12
 */
import { type Field, type Validation, cleanFields, liveFields } from "./lib/model";

const [typeId, ...rest] = process.argv.slice(2);
if (!typeId || typeId.startsWith("--")) {
  console.error(
    "usage: model-patch.ts <contentTypeId> [--add-value f v] [--add-link f t1,t2] [--set-max f n] [--add-field '<json>']"
  );
  process.exit(2);
}

const fields = await liveFields(typeId);
if (!fields) {
  console.error(`No content type "${typeId}" in the live space.`);
  process.exit(1);
}
const log: string[] = [];
const fail = (msg: string): never => {
  console.error(`error: ${msg}`);
  process.exit(1);
};
const need = (f: string): Field =>
  fields.find((x) => x.id === f) ?? fail(`${typeId} has no field "${f}"`);

/** The validation list a link-target edit belongs to: the item validations for Array fields. */
const linkValidations = (f: Field): Validation[] => {
  const holder = f.type === "Array" ? f.items : f;
  if (!holder) return fail(`${f.id} is not a link field`);
  holder.validations ??= [];
  return holder.validations;
};

for (let i = 0; i < rest.length;) {
  const op = rest[i];
  if (op === "--add-value") {
    const f = need(rest[i + 1]);
    const value = rest[i + 2];
    const v =
      (f.validations ??= []).find((x) => x.in) ??
      fail(`${f.id} has no dropdown (\`in\`) validation`);
    if (v.in!.includes(value)) fail(`${f.id} already has "${value}"`);
    v.in!.push(value);
    log.push(`${f.id}: + value "${value}"`);
    i += 3;
  } else if (op === "--add-link") {
    const f = need(rest[i + 1]);
    const add = rest[i + 2].split(",").filter(Boolean);
    const vals = linkValidations(f);
    let v = vals.find((x) => x.linkContentType);
    if (!v) vals.push((v = { linkContentType: [] }));
    const fresh = add.filter((t) => !v!.linkContentType!.includes(t));
    v.linkContentType!.push(...fresh);
    log.push(`${f.id}: + link types ${fresh.join(", ") || "(none new)"}`);
    i += 3;
  } else if (op === "--set-max") {
    const f = need(rest[i + 1]);
    const n = Number(rest[i + 2]);
    if (!Number.isFinite(n)) fail(`--set-max needs a number, got "${rest[i + 2]}"`);
    const vals = (f.validations ??= []);
    const v = vals.find((x) => x.size);
    const was = v?.size?.max;
    if (v) v.size = { ...v.size, max: n };
    else vals.push({ size: { max: n } });
    log.push(`${f.id}: max ${was ?? "none"} -> ${n}`);
    i += 3;
  } else if (op === "--add-field") {
    const f = JSON.parse(rest[i + 1]) as Field;
    if (!f.id || !f.name || !f.type) fail("--add-field needs id, name and type");
    if (fields.some((x) => x.id === f.id)) fail(`${typeId} already has a field "${f.id}"`);
    fields.push({ required: false, localized: false, ...f });
    log.push(`+ field ${f.id} (${f.type})`);
    i += 2;
  } else {
    fail(`unknown option "${op}"`);
  }
}

console.error(
  log.length
    ? `${typeId}:\n  ${log.join("\n  ")}`
    : `${typeId}: no edits (printing the live fields unchanged)`
);
console.log(JSON.stringify(cleanFields(fields)));
