/**
 * Alignment audit: x / width / height of every text node and image, source vs local.
 *
 * Heights (anchors.ts) can match while columns start 20px off, widths wrap differently or the nav
 * sits 60px right. This matches text nodes (and images by file name) between the two pages and
 * lists the ones whose left edge differs by more than 6px, or whose width/height differs by more
 * than ~10-15%. Same lazy-load scroll as anchors.ts. Expect noise: wrapped-text boxes differ in
 * width, and carousels/marquees start on different items. Look for patterns (every nav link,
 * every second column) and fix those first.
 *
 * Usage: bun run .claude/skills/compare-page/align-audit.ts <sourceUrl> <localPath> [--viewport 1440]
 */
import { chromium } from "playwright";

const [sourceUrl, localPath] = process.argv.slice(2);
if (!sourceUrl || !localPath) {
  console.error("usage: align-audit.ts <sourceUrl> <localPath> [--viewport 1440]");
  process.exit(1);
}
const vi = process.argv.indexOf("--viewport");
const width = vi > -1 ? Number(process.argv[vi + 1]) : 1440;
const local = localPath.startsWith("http") ? localPath : `http://localhost:3000${localPath}`;

type Box = { x: number; y: number; w: number; h: number };
const browser = await chromium.launch();
const data: Record<string, Record<string, Box>> = {};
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
  for (let y = 0; y < 30_000; y += 600) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(120);
  }
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(1200);
  data[name] = await page.evaluate(() => {
    const out: Record<string, { x: number; y: number; w: number; h: number }> = {};
    document.querySelectorAll("h1,h2,h3,p,a,button,li,span,img").forEach((e) => {
      const r = e.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return;
      const own = [...e.childNodes]
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent)
        .join("")
        .trim();
      const key =
        e.tagName === "IMG"
          ? "img:" + ((e as HTMLImageElement).currentSrc.split("/").pop() ?? "").slice(0, 24)
          : own.slice(0, 32);
      if (key.length < 4 || key in out) return;
      out[key] = {
        x: Math.round(r.x),
        y: Math.round(r.y + scrollY),
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    });
    return out;
  });
}
await browser.close();

const rows: string[] = [];
for (const [key, s] of Object.entries(data.src)) {
  const l = data.loc[key];
  if (!l) continue;
  const dx = l.x - s.x;
  const dw = l.w - s.w;
  const dh = l.h - s.h;
  if (
    Math.abs(dx) > 6 ||
    (Math.abs(dw) > 30 && Math.abs(dw) / s.w > 0.1) ||
    (Math.abs(dh) > 12 && Math.abs(dh) / s.h > 0.15)
  )
    rows.push(
      `${String(s.y).padStart(6)}  dx ${String(dx).padStart(5)}  dw ${String(dw).padStart(5)}  dh ${String(dh).padStart(5)}  ${key}`
    );
}
console.log("source y  (local - source)");
console.log(rows.sort().join("\n") || "no differences above threshold");
