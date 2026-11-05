/**
 * Tweak: try CSS variants on the running production server and score each one, no rebuild.
 *
 * Most rebuilds exist to test a spacing or size value (`--page-gap`, a heading size, a section
 * padding). Here each variant is injected as a style tag into localhost, the page is re-measured,
 * and the heading drift against the (cached) source is scored. Pick the winner, put it in code,
 * rebuild once. Lower sum|step| is better; last drift and height delta should approach 0.
 *
 * Variants are `name=css`. Quote them. The baseline (no CSS) is always included.
 *
 * Usage:
 *   bun run .claude/skills/compare-page/tweak.ts <sourceUrl> <localPath> [--out <compareDir>]
 *     [--viewport 1440] --variant 'gap-7=:root{--page-gap:7rem}' --variant 'gap-9=:root{--page-gap:9rem}'
 *
 * Only layout CSS can be tried this way; anything needing a component change still needs a build.
 * Tailwind utility classes that were never emitted by the build won't exist, so write plain CSS.
 * Use !important if the production CSS out-specifies the variant.
 */
import { parseArgs } from "node:util";
import { chromium } from "playwright";

import { diffHeadings, load, measure, sourceMeasure, toLocalUrl } from "./measure";

const { values: f, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string" },
    viewport: { type: "string", default: "1440" },
    variant: { type: "string", multiple: true, default: [] },
  },
});
const [sourceUrl, localPath] = positionals;
if (!sourceUrl || !localPath || !f.variant!.length) {
  console.error(
    "usage: tweak.ts <sourceUrl> <localPath> [--out dir] [--viewport 1440] --variant 'name=css' ..."
  );
  process.exit(1);
}
const width = Number(f.viewport);
const out = f.out ?? `.xerox/${new URL(sourceUrl).hostname || "saved-copy"}/compare`;
const localUrl = toLocalUrl(localPath);

const browser = await chromium.launch();
const src = await sourceMeasure(browser, sourceUrl, width, { out });
const page = await browser.newPage({
  reducedMotion: "reduce",
  viewport: { width, height: width < 600 ? 844 : 900 },
});
await load(page, localUrl);

const variants = [
  { name: "baseline", css: "" },
  ...f.variant!.map((v) => {
    const i = v.indexOf("=");
    if (i < 0) throw new Error(`variant must be name=css, got: ${v}`);
    return { name: v.slice(0, i), css: v.slice(i + 1) };
  }),
];

console.log(
  `${"variant".padEnd(20)} ${"height Δ".padStart(9)} ${"last drift".padStart(11)} ${"sum|step|".padStart(10)} ${"max|step|".padStart(10)} ${"missing".padStart(8)}`
);
for (const v of variants) {
  const tag = v.css ? await page.addStyleTag({ content: v.css }) : null;
  await page.waitForTimeout(150);
  const d = diffHeadings(src, await measure(page, localUrl));
  console.log(
    `${v.name.padEnd(20)} ${String(d.heightDelta).padStart(9)} ${String(d.lastDrift).padStart(11)} ${String(d.sumAbsStep).padStart(10)} ${String(d.maxAbsStep).padStart(10)} ${String(d.missing).padStart(8)}`
  );
  await tag?.evaluate((e) => e.remove());
}
await browser.close();
