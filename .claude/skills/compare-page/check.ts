/**
 * Check: heading drift + page height (+ optional alignment audit) in one browser session.
 *
 * Replaces running anchors.ts, heading-diff.ts and align-audit.ts separately (each launched its own
 * browser and reloaded the source). The source side is measured once and cached in
 * `<out>/<width>/source-measure.json`, so a fix loop only loads localhost. It does NOT pixel-diff:
 * use compare-page.ts for that and for the strips.
 *
 * Usage:
 *   bun run .claude/skills/compare-page/check.ts <sourceUrl> <localPath> [--out <compareDir>]
 *     [--viewports 1440,390] [--align] [--refresh-source] [--no-cache]
 *
 * --align          also list text/images whose x, width or height differ (the old align-audit)
 * --refresh-source re-measure the source (do it if the source page itself changed)
 * --no-cache       never read or write the cache (use in parallel subagents sharing one out dir)
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

import { diffBoxes, diffHeadings, load, measure, sourceMeasure, toLocalUrl } from "./measure";

const { values: f, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string" },
    viewports: { type: "string", default: "1440,390" },
    align: { type: "boolean", default: false },
    "refresh-source": { type: "boolean", default: false },
    "no-cache": { type: "boolean", default: false },
  },
});
const [sourceUrl, localPath] = positionals;
if (!sourceUrl || !localPath) {
  console.error(
    "usage: check.ts <sourceUrl> <localPath> [--out dir] [--viewports 1440,390] [--align]"
  );
  process.exit(1);
}
const out = f.out ?? `.xerox/${new URL(sourceUrl).hostname || "saved-copy"}/compare`;
const localUrl = toLocalUrl(localPath);

/**
 * Height deltas the run chose on purpose (a dropped scroll runway, a removed widget), written
 * in `decisions.md` next to the compare folder as `deliberate-delta[@1440]: -964 <reason>`
 * (negative = local is meant to be shorter). Without a width it applies to every viewport.
 */
function deliberateDelta(width: number): number {
  const file = join(out, "..", "decisions.md");
  if (!existsSync(file)) return 0;
  let sum = 0;
  for (const m of readFileSync(file, "utf8").matchAll(/deliberate-delta(?:@(\d+))?:\s*(-?\d+)/gi))
    if (!m[1] || Number(m[1]) === width) sum += Number(m[2]);
  return sum;
}

const browser = await chromium.launch();
for (const width of f.viewports!.split(",").map(Number)) {
  const [src, loc] = await Promise.all([
    sourceMeasure(browser, sourceUrl, width, {
      out,
      refresh: f["refresh-source"],
      boxes: f.align,
      cache: !f["no-cache"],
    }),
    (async () => {
      const page = await browser.newPage({
        reducedMotion: "reduce",
        viewport: { width, height: width < 600 ? 844 : 900 },
      });
      await load(page, localUrl);
      const m = await measure(page, localUrl, f.align);
      await page.close();
      return m;
    })(),
  ]);

  const d = diffHeadings(src, loc);
  console.log(`\n== ${width}px ==`);
  console.log(
    `${"source y".padStart(8)} ${"local y".padStart(8)} ${"drift".padStart(6)} ${"step".padStart(6)}  heading`
  );
  for (const r of d.rows)
    console.log(
      `${String(r.sy).padStart(8)} ${String(r.ly ?? "-").padStart(8)} ${String(r.drift ?? "-").padStart(6)} ${String(r.step ?? "-").padStart(6)}  ${r.text}`
    );
  console.log(
    `page height: source ${src.height}, local ${loc.height} (${d.heightDelta >= 0 ? "+" : ""}${d.heightDelta}) | sum|step| ${d.sumAbsStep}, max|step| ${d.maxAbsStep}, missing locally ${d.missing}, extra locally ${d.extraLocal}`
  );
  const planned = deliberateDelta(width);
  if (planned)
    console.log(
      `deliberate deltas (decisions.md): ${planned}px -> remaining unexplained gap ${d.heightDelta - planned}px`
    );
  if (d.missing || d.extraLocal)
    console.log(
      "! heading sets differ: a missing or renamed section, or copy that was not verbatim"
    );
  if (f.align) {
    console.log("\nalignment (source y, local - source):");
    console.log(diffBoxes(src, loc).join("\n") || "no differences above threshold");
  }
}
console.log(
  "\nstep = how much a section added to the drift: the section above that heading is too tall (+) or short (-). Fix the biggest |step| first."
);
await browser.close();
