/**
 * Compare Page Script
 *
 * Screenshots a source URL and the local page at each viewport, then pixel-diffs
 * them with pixelmatch. Both pages get the same preparation so the diff measures
 * layout/styling, not noise: animations frozen, cookie banners hidden, lazy images
 * scrolled in, web fonts awaited, optional masks applied.
 *
 * Per viewport it writes source.png, local.png, diff.png and report.json to
 * `<outDir>/<width>/` and prints mismatch %, height delta and the worst 400px bands
 * (where to look next). Exit code is 0 unless --max is given and exceeded: the mismatch % is a trend line, not a pass/fail (real pages rarely get under ~10%).
 *
 * Usage:
 *   bun run .claude/skills/compare-page/compare-page.ts <sourceUrl> <localUrlOrPath> [outDir]
 *     [--viewports 1440,390] [--max <percent>] [--mask ".sel1,.sel2"] [--mask-chrome] [--reuse-source]
 *
 * --reuse-source skips re-capturing the source when <outDir>/<width>/source.png exists: the source
 * does not change between fix iterations, so this halves capture time. Drop it after changing
 * --mask/--mask-chrome (the masks are baked into the source screenshot) or if the source changed.
 *
 * A local path like "/en-US/blog/my-post" is prefixed with http://localhost:3000.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import pixelmatch from "pixelmatch";
import { type Page, chromium } from "playwright";
import { PNG } from "pngjs";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    viewports: { type: "string", default: "1440,390" },
    max: { type: "string", default: "" },
    mask: { type: "string", default: "" },
    "mask-chrome": { type: "boolean", default: false },
    "reuse-source": { type: "boolean", default: false },
  },
});

const [sourceUrl, localArg, outArg] = positionals;
if (!sourceUrl || !localArg) {
  console.error(
    'Usage: bun run .claude/skills/compare-page/compare-page.ts <sourceUrl> <localUrlOrPath> [outDir] [--viewports 1440,390] [--max <percent>] [--mask ".sel"] [--mask-chrome]'
  );
  process.exit(1);
}
const localUrl = localArg.startsWith("/") ? `http://localhost:3000${localArg}` : localArg;
const outDir = outArg ?? join(".xerox", new URL(sourceUrl).hostname || "saved-copy", "compare");
// Optional pass/fail gate. Off by default: pixel % is dominated by text drift and art/crop differences, so a fixed bar like 2% is not reachable on real pages.
const maxPercent = flags.max ? Number(flags.max) : Infinity;
const BAND = 400;

/** Hidden on both pages before capture: consent banners, video/iframes (never stable), user masks. */
const NOISE_SELECTORS = [
  "#onetrust-consent-sdk",
  "#CybotCookiebotDialog",
  "#truste-consent-track",
  "[id*='cookie' i]",
  "[class*='cookie' i]",
  "[id*='consent' i]",
  "[class*='consent' i]",
  "[aria-label*='cookie' i]",
  "video",
  "iframe",
  "[id*='chat' i][style*='fixed']",
];
const maskSelectors = [
  ...NOISE_SELECTORS,
  ...flags
    .mask!.split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  ...(flags["mask-chrome"]
    ? ["header", "nav", "footer", "[role=banner]", "[role=contentinfo]"]
    : []),
];

async function capture(page: Page, url: string): Promise<PNG> {
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  await page.addStyleTag({
    content: `*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}
${maskSelectors.join(",")}{visibility:hidden!important}`,
  });
  // Scroll through so lazy images and scroll-triggered content render, then return to top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 100));
    }
    window.scrollTo(0, 0);
    await document.fonts.ready;
  });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(300);
  return PNG.sync.read(await page.screenshot({ fullPage: true }));
}

/** Copies `img` onto a white canvas of the given size, so unequal heights can be diffed. */
function pad(img: PNG, width: number, height: number): PNG {
  const out = new PNG({ width, height });
  out.data.fill(255);
  PNG.bitblt(img, out, 0, 0, Math.min(img.width, width), Math.min(img.height, height), 0, 0);
  return out;
}

// A dev server never goes network-idle, hot-reloads mid-capture and renders unminified CSS, so
// diff numbers from it are unreliable. Warn loudly; also catches a stale server holding the port.
// Do NOT match plain "turbopack": Next 16 production HTML also references `turbopack-*.js` chunks.
{
  const localBase = process.argv[4]?.startsWith("http") ? process.argv[4] : "http://localhost:3000";
  const probe = await fetch(`${localBase}${process.argv[3]}`)
    .then((r) => r.text())
    .catch(() => "");
  if (/_next\/static\/development|webpack-hmr|hmr-client|turbopack%5D_browser_dev/i.test(probe)) {
    console.warn(
      "WARNING: localhost looks like `next dev`. Run `lsof -ti :3000 | xargs kill`, then `bun run build && bun run start`, and re-run for reliable numbers."
    );
  }
}

const browser = await chromium.launch();
const results: {
  viewport: number;
  mismatchPercent: number;
  heightSource: number;
  heightLocal: number;
  worstBands: { y: string; percent: number }[];
}[] = [];

for (const width of flags.viewports!.split(",").map(Number)) {
  const dir = join(outDir, String(width));
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({
    // Autoplaying carousels honor this, so every capture shows the first slide.
    reducedMotion: "reduce",
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
  });
  const cachedSource = join(dir, "source.png");
  const [src, loc] = await Promise.all([
    flags["reuse-source"] && existsSync(cachedSource)
      ? PNG.sync.read(readFileSync(cachedSource))
      : capture(await context.newPage(), sourceUrl),
    capture(await context.newPage(), localUrl),
  ]);
  await context.close();

  const w = Math.max(src.width, loc.width);
  const h = Math.max(src.height, loc.height);
  const a = pad(src, w, h),
    b = pad(loc, w, h),
    diff = new PNG({ width: w, height: h });
  const diffPixels = pixelmatch(a.data, b.data, diff.data, w, h, {
    threshold: 0.1,
    diffColor: [255, 0, 0],
  });

  // Count diff pixels per BAND-px row band to point at where the mismatch lives.
  const bands = new Array(Math.ceil(h / BAND)).fill(0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (diff.data[i] > 200 && diff.data[i + 1] < 60 && diff.data[i + 2] < 60)
        bands[Math.floor(y / BAND)]++;
    }
  }
  const worstBands = bands
    .map((count, i) => ({
      y: `${i * BAND}-${Math.min(h, (i + 1) * BAND)}`,
      percent: +((count / (w * Math.min(BAND, h - i * BAND))) * 100).toFixed(1),
    }))
    .sort((x, y) => y.percent - x.percent)
    .slice(0, 5);

  const mismatchPercent = +((diffPixels / (w * h)) * 100).toFixed(2);
  const result = {
    viewport: width,
    mismatchPercent,
    heightSource: src.height,
    heightLocal: loc.height,
    worstBands,
  };
  results.push(result);
  writeFileSync(join(dir, "source.png"), PNG.sync.write(src));
  writeFileSync(join(dir, "local.png"), PNG.sync.write(loc));
  writeFileSync(join(dir, "diff.png"), PNG.sync.write(diff));
  writeFileSync(join(dir, "report.json"), JSON.stringify(result, null, 2));
}
await browser.close();

for (const r of results) {
  const delta = r.heightLocal - r.heightSource;
  console.log(
    `${r.viewport}px: ${r.mismatchPercent}% mismatch | height source ${r.heightSource} vs local ${r.heightLocal} (${delta >= 0 ? "+" : ""}${delta})`
  );
  console.log(`   worst bands: ${r.worstBands.map((b) => `${b.y} (${b.percent}%)`).join(", ")}`);
}
console.log(`Output: ${outDir}`);
const pass = results.every((r) => r.mismatchPercent < maxPercent);
console.log(
  maxPercent === Infinity
    ? "Mismatch is a trend line, not a pass/fail: judge by section heights (compare-sections / heading anchors) and the side-by-side strips."
    : pass
      ? `PASS: all viewports under ${maxPercent}%`
      : `FAIL: over ${maxPercent}% on ${results
          .filter((r) => r.mismatchPercent >= maxPercent)
          .map((r) => r.viewport)
          .join(", ")}`
);
process.exit(pass ? 0 : 1);
