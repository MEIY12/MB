/**
 * Scroll-stability check: does the page move on its own?
 *
 * Loads a URL, scrolls to `--y` (default 1500), then samples `scrollY` every `--every` ms
 * (default 3500) for `--samples` samples (default 5, i.e. long enough to cover a couple of
 * autoplay ticks of a carousel). Any change in `scrollY` with no input is a bug: usually a
 * carousel or tab component calling `scrollIntoView()` (which scrolls the whole page, not just
 * its own row), `focus()` without `preventScroll`, or a layout shift above the viewport.
 *
 * Usage: bun run .claude/skills/compare-page/scroll-check.ts http://localhost:3000/en-US/home [--y 1500] [--every 3500] [--samples 5] [--viewport 1440]
 * Exit code 1 when the position moved.
 */
import { chromium } from "playwright";

const args = process.argv.slice(2);
const url = args.find((a) => a.startsWith("http"));
if (!url) {
  console.error("usage: scroll-check.ts <url> [--y N] [--every ms] [--samples N] [--viewport W]");
  process.exit(2);
}
const opt = (name: string, fallback: number) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
const y = opt("y", 1500);
const every = opt("every", 3500);
const samples = opt("samples", 5);
const width = opt("viewport", 1440);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height: 900 } });
await page.goto(url, { waitUntil: "networkidle" });
await page.evaluate((top) => window.scrollTo(0, top), y);
await page.waitForTimeout(300);
const start = await page.evaluate(() => window.scrollY);
const seen: number[] = [];
for (let i = 0; i < samples; i++) {
  await page.waitForTimeout(every);
  seen.push(await page.evaluate(() => window.scrollY));
}
await browser.close();

const moved = seen.some((v) => Math.abs(v - start) > 1);
console.log(`start ${start} -> ${seen.join(", ")} (every ${every}ms)`);
console.log(
  moved
    ? "FAIL: the page scrolled by itself (look for scrollIntoView/focus in carousels)"
    : "ok: scroll position is stable"
);
process.exit(moved ? 1 : 0);
