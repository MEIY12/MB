/**
 * optimize-content — find the components on a page and what's already optimizing them (read-only)
 *
 * Replaces hand-walking page → hero/content → component lookups. Prints each
 * component that has an `nt_experiences` field, in render order, with the
 * experiences already attached (first = wins, see references/data-model.md) and
 * each one's audience. Use it before planning so conflicts are known up front.
 *
 * Usage:
 *   bun run .claude/skills/optimize-content/scripts/find-baseline.ts <page-slug> [--space <id>] [--env <id>]
 *
 * Looks at the page's `hero` and `content` fields (one level; nested collection
 * items are listed by id with a note if they hold more entries).
 */
import { type CmaEntry, type Link, cma, fail, findEntry, resolveTarget, val } from "./lib";

const slug = process.argv[2];
if (!slug || slug.startsWith("--")) fail("Usage: find-baseline.ts <page-slug>");

const t = await resolveTarget();
const L = t.locale;

/** Display name for any entry: internalName, else nt_name, else its id. */
const name = (e: CmaEntry) =>
  val<string>(e, "internalName", L) ?? val<string>(e, "nt_name", L) ?? e.sys.id;

// The slug is unique across page types; search the two page types that route by slug.
let page: CmaEntry | undefined;
for (const type of ["uniquePage", "contentHub"]) {
  const r = await cma<{ items: CmaEntry[] }>(
    t,
    `/entries?content_type=${type}&fields.slug=${slug}&limit=1`
  );
  if (r.items[0]) page = r.items[0];
}
if (!page) fail(`No uniquePage/contentHub with slug "${slug}"`);

console.log(`Page: ${name(page)} (${page.sys.id})\n`);

const refs = ["hero", "content"].flatMap((f) =>
  (val<Link[]>(page!, f, L) ?? []).map((l) => ({ field: f, id: l.sys.id }))
);
for (const { field, id } of refs) {
  const e = await findEntry(t, id);
  if (!e) continue;
  const type = e.sys.contentType.sys.id;
  const exps = val<Link[]>(e, "nt_experiences", L);
  if (!("nt_experiences" in e.fields) && !exps) {
    console.log(`${field}: ${type} ${id} "${name(e)}" — no experiences`);
    continue;
  }
  console.log(`${field}: ${type} ${id} "${name(e)}"`);
  for (const [i, l] of (exps ?? []).entries()) {
    const x = await findEntry(t, l.sys.id);
    if (!x) continue;
    const aud = val<Link>(x, "nt_audience", L);
    const a = aud && (await findEntry(t, aud.sys.id));
    console.log(
      `   ${i + 1}. ${name(x)} (${x.sys.id}) — audience: ${a ? name(a) : 'NONE (shows as "All Visitors")'}${i === 0 ? "   ← wins ties" : ""}`
    );
  }
}
