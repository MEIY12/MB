/**
 * Heading anchors: source vs local, side by side.
 *
 * Prints the document y of every h1/h2/h3 on the source and on localhost (matched in order), the
 * drift (local - source) and how much each step added, plus the full page height. This is the
 * measurement to fix heights by: the whole-page % mostly measures cumulative offset, and the
 * per-section table can use a different source capture. Both pages are scrolled to the very bottom
 * first so lazy images load; without that a source can measure 1,000px shorter (palmata: 12,288
 * vs 13,019).
 *
 * Usage: bun run .claude/skills/compare-page/anchors.ts <sourceUrl> <localPath> [--viewport 1440]
 * Run it at 1440 and 390. Needs the production server on :3000 (see xerox-page serve.sh).
 */
import { chromium } from "playwright";

const [sourceUrl, localPath] = process.argv.slice(2);
if (!sourceUrl || !localPath) {
  console.error("usage: anchors.ts <sourceUrl> <localPath> [--viewport 1440]");
  process.exit(1);
}
const vi = process.argv.indexOf("--viewport");
const width = vi > -1 ? Number(process.argv[vi + 1]) : 1440;
const local = localPath.startsWith("http") ? localPath : `http://localhost:3000${localPath}`;

const browser = await chromium.launch();
type A = { y: number; t: string };
const result: Record<string, { anchors: A[]; height: number }> = {};
for (const [name, url] of [
  ["src", sourceUrl],
  ["loc", local],
] as const) {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width, height: width < 600 ? 844 : 900 },
  });
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(1500);
  // Fixed generous upper bound (scrollHeight grows as images load, so don't trust it mid-scroll).
  for (let y = 0; y < 30_000; y += 600) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(120);
  }
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(1200);
  result[name] = await page.evaluate(() => ({
    anchors: [...document.querySelectorAll("h1,h2,h3")]
      .filter((e) => e.getBoundingClientRect().height > 5)
      .map((e) => ({
        y: Math.round(e.getBoundingClientRect().y + scrollY),
        t: (e.textContent ?? "").trim().slice(0, 34),
      })),
    height: document.documentElement.scrollHeight,
  }));
}
await browser.close();

console.log(
  `${"source y".padStart(8)} ${"local y".padStart(8)} ${"drift".padStart(6)} ${"step".padStart(6)}  heading`
);
let prev = 0;
const n = Math.min(result.src.anchors.length, result.loc.anchors.length);
for (let i = 0; i < n; i++) {
  const s = result.src.anchors[i];
  const l = result.loc.anchors[i];
  const drift = l.y - s.y;
  console.log(
    `${String(s.y).padStart(8)} ${String(l.y).padStart(8)} ${String(drift).padStart(6)} ${String(drift - prev).padStart(6)}  ${s.t}`
  );
  prev = drift;
}
if (result.src.anchors.length !== result.loc.anchors.length)
  console.log(
    `! heading counts differ (source ${result.src.anchors.length}, local ${result.loc.anchors.length}): rows after the first mismatch are unreliable`
  );
console.log(
  `page height: source ${result.src.height}, local ${result.loc.height} (${result.loc.height - result.src.height})`
);
console.log(
  "step = how much this section added to the drift: the section above this heading is too tall (+) or short (-)."
);
