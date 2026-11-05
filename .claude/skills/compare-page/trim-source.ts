/**
 * Trim Source
 *
 * Makes a like-for-like comparison possible when a section is deliberately NOT built (a personalized
 * "recently viewed" row, a cookie banner, a live widget). Instead of living with a pixel % that is
 * mostly offset, it writes a copy of the saved source with that block collapsed, and a negative or
 * positive margin on it so the page height equals the local page's, at 1440 and 390.
 *
 * It appends a <style> to the END of the file: SingleFile saves are often minified with no `</head>`.
 *
 *   bun run .claude/skills/compare-page/trim-source.ts <source.html> --hide "<css selector>" \
 *     --local http://localhost:3000/en-US/<slug> [--out <source-trimmed.html>]
 *
 * Then compare against the trimmed file (a separate --out dir keeps the untrimmed numbers):
 *   compare-page.ts file://…/source-trimmed.html /en-US/<slug> .xerox/<host>/<slug>/compare-trimmed
 *
 * Find the selector with the probe in `inspect-source.ts`, or by walking up from the heading in a
 * 10-line Playwright script. Pick the outermost element that has the block's own height.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: { hide: { type: "string" }, local: { type: "string" }, out: { type: "string" } },
});
const file = positionals[0];
if (!file || !flags.hide || !flags.local) {
  console.error(
    'usage: trim-source.ts <source.html> --hide "<selector>" --local <local url> [--out file]'
  );
  process.exit(1);
}
const html = readFileSync(file, "utf8");
const sel = flags.hide;
const collapse = `${sel}{display:block!important;height:0!important;overflow:hidden!important;visibility:hidden!important;padding:0!important;margin-bottom:0!important;`;
const withStyle = (m1440: number, m390: number) =>
  html +
  `<style id="xerox-trim">${collapse}margin-top:${m1440}px!important}@media(max-width:500px){${sel}{margin-top:${m390}px!important}}</style>`;

const browser = await chromium.launch();
const height = async (target: string, w: number) => {
  const p = await browser.newPage({ viewport: { width: w, height: 900 } });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto(target, { waitUntil: "load" });
  await p.waitForTimeout(1200);
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
  });
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.close();
  return h;
};
const tmp = "/tmp/xerox-trim-probe.html";
writeFileSync(tmp, withStyle(0, 0));
const margins: number[] = [];
for (const w of [1440, 390]) {
  const src = await height("file://" + tmp, w);
  const loc = await height(flags.local, w);
  margins.push(loc - src);
  console.log(`${w}px: collapsed source ${src} vs local ${loc} → margin-top ${loc - src}px`);
}
await browser.close();
const out = flags.out ?? file.replace(/\.html$/, "-trimmed.html");
writeFileSync(out, withStyle(margins[0], margins[1]));
console.log(`Wrote ${out}. Log it: deliberate omission "${sel}" (compare against ${out}).`);
