/**
 * Heading diff: y of every h1/h2/h3 in <main> (outside <aside>) on the source and on localhost, with the
 * drift and the step each section added. Use instead of `anchors.ts` on pages with a sticky sidebar
 * (anchors.ts also matches the sidebar's copies of headings and goes wrong) and on pages whose full-page
 * screenshots blank out reveal-on-scroll content.
 *
 * Usage: bun run .claude/skills/compare-page/heading-diff.ts <sourceUrl> <localPath> [--viewport 390]
 * Last row (`__height`) is the page height on both sides.
 */
import { chromium } from "playwright";

const [sourceUrl, localPath] = process.argv.slice(2);
const vwIdx = process.argv.indexOf("--viewport");
const vw = vwIdx > -1 ? Number(process.argv[vwIdx + 1]) : 1440;
if (!sourceUrl || !localPath)
  throw new Error("usage: heading-diff.ts <sourceUrl> <localPath> [--viewport 390]");

const browser = await chromium.launch();
async function headings(url: string) {
  const page = await browser.newPage({ viewport: { width: vw, height: 900 } });
  await page.goto(url, { waitUntil: "networkidle" });
  // Scroll through once so lazy images and reveal-on-scroll content settle, then measure from the top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  return page.evaluate(() =>
    Array.from(document.querySelectorAll("main h1, main h2, main h3"))
      .filter((h) => !h.closest("aside"))
      .map(
        (h) =>
          [
            h.textContent!.trim().slice(0, 38),
            Math.round(h.getBoundingClientRect().top + scrollY),
          ] as [string, number]
      )
      .concat([["__height", document.documentElement.scrollHeight]])
  );
}
const source = await headings(sourceUrl);
const local = await headings(new URL(localPath, "http://localhost:3000").toString());
console.log("source  local  drift  step  heading");
let prev = 0;
for (const [text, y] of source) {
  const hit = local.find(([t]) => t === text);
  const drift = hit ? hit[1] - y : NaN;
  console.log(
    `${String(y).padStart(6)} ${String(hit?.[1] ?? "-").padStart(6)} ${String(drift).padStart(6)} ${String(drift - prev).padStart(5)}  ${text}`
  );
  if (hit) prev = drift;
}
await browser.close();
