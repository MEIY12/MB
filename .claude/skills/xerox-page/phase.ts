/**
 * Phase timer: records where a xerox run spends its time.
 *
 * Call it at the END of each activity with a label for what just finished. The time since the
 * previous mark is attributed to that label. Marks go to `<dir>/timings.tsv`
 * (epoch-ms, seconds-since-last, label).
 *
 *   bun run .claude/skills/xerox-page/phase.ts <dir> <label>     record a mark ("start" for the first)
 *   bun run .claude/skills/xerox-page/phase.ts <dir> --summary   totals per label, largest first
 *
 * Labels to use: start, asked-user, extract, assets, theme, plan, model, components, entries,
 * fan-out, build, compare, fix, report. Reuse the same label every time so repeats add up.
 */
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [dir, label] = process.argv.slice(2);
if (!dir || !label) {
  console.error("usage: phase.ts <dir> <label|--summary>");
  process.exit(1);
}
const file = join(dir, "timings.tsv");
const rows = existsSync(file)
  ? readFileSync(file, "utf8")
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((l) => l.split("\t"))
  : [];

if (label === "--summary") {
  const totals = new Map<string, { secs: number; n: number }>();
  for (const [, secs, name] of rows) {
    const t = totals.get(name) ?? { secs: 0, n: 0 };
    totals.set(name, { secs: t.secs + Number(secs), n: t.n + 1 });
  }
  const fmt = (s: number) => `${Math.floor(s / 60)}m${String(s % 60).padStart(2, "0")}s`;
  const all = [...totals.entries()].sort((a, b) => b[1].secs - a[1].secs);
  const sum = all.reduce((n, [, t]) => n + t.secs, 0);
  for (const [name, t] of all)
    console.log(
      `${name.padEnd(14)} ${fmt(t.secs).padStart(7)}  ${String(Math.round((t.secs / sum) * 100)).padStart(3)}%  x${t.n}`
    );
  console.log(`${"total".padEnd(14)} ${fmt(sum).padStart(7)}`);
} else {
  const now = Date.now();
  const last = rows.length ? Number(rows[rows.length - 1][0]) : now;
  appendFileSync(file, `${now}\t${Math.round((now - last) / 1000)}\t${label}\n`);
}
