/**
 * Compare Sections Script
 *
 * Per-section scoreboard. The whole-page pixel diff mostly measures cumulative offset (one
 * section 100px short makes everything below it "wrong"), and `section-offsets.ts` only matches
 * sections that happen to be top-level elements with the same text. This script instead anchors on
 * TEXT: for each source section (from extract.json) it finds where that section's first line sits
 * on the source page and on the local page, so the height of a section is "distance to the next
 * anchor" on both sides, whatever the DOM looks like. It then crops each section out of the two
 * full-page screenshots from compare-page, aligned on their anchors, and diffs just that crop.
 *
 * Output per section: anchor y and height on each side, Δy, Δh, and the pixel mismatch of the
 * aligned crop. Fix the sections with the biggest |Δh| first, then the highest mismatch.
 *
 * Run compare-page first (it writes <xerox>/compare/<viewport>/{source,local}.png); re-run it after
 * every rebuild or the crops are stale.
 *
 * Usage:
 *   bun run .claude/skills/compare-page/compare-sections.ts <localPath> <xerox folder> \
 *     [--viewport=1440] [--base=http://localhost:3000] [--compare=<dir>]
 */
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import pixelmatch from "pixelmatch";
import { type Page, chromium } from "playwright";
import { PNG } from "pngjs";

const args = process.argv.slice(2);
const flag = (name: string, fallback: string) =>
  args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const [localPath, folder] = args.filter((a) => !a.startsWith("--"));
if (!localPath || !folder) {
  console.error(
    "Usage: compare-sections.ts <localPath> <xerox folder> [--viewport=1440] [--base=URL] [--compare=dir]"
  );
  process.exit(1);
}
const viewport = Number(flag("viewport", "1440"));
const base = flag("base", "http://localhost:3000");
const compareDir = flag("compare", join(folder, "compare"));

type Section = { rect: { y: number; h: number }; text: string };
const extract = JSON.parse(readFileSync(join(folder, "extract.json"), "utf8")) as {
  url: string;
  sections: Section[];
};

/** Normalized anchor: first line with some substance, quotes straightened, lowercased, 28 chars. */
const norm = (t: string) =>
  t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
const anchors = extract.sections.map((s) => {
  const line = s.text.split("\n").find((l) => norm(l).length >= 8) ?? "";
  return norm(line).slice(0, 28);
});

/**
 * Finds the top y of each anchor on a page, walking forward only (sections are in order), and
 * descending to the deepest element that still starts with the anchor text.
 */
async function anchorYs(page: Page): Promise<(number | null)[]> {
  return page.evaluate((list) => {
    const norm = (t: string) =>
      t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
    const els = [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((el) => !/^(SCRIPT|STYLE|NOSCRIPT|SVG|PATH)$/i.test(el.tagName))
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { el, top: r.top + scrollY, h: r.height, text: norm(el.innerText ?? "") };
      })
      .filter((e) => e.h > 0 && e.text.length > 0);
    let from = 0;
    return list.map((anchor) => {
      if (!anchor) return null;
      const i = els.findIndex((e, k) => k >= from && e.text.startsWith(anchor));
      if (i < 0) return null;
      // descend: the deepest following element (a descendant) that still starts with the anchor
      let best = i;
      for (let k = i + 1; k < els.length && els[i].el.contains(els[k].el); k++) {
        if (els[k].text.startsWith(anchor)) best = k;
      }
      from = i;
      return Math.round(els[best].top);
    });
  }, anchors);
}

const browser = await chromium.launch();
async function measure(url: string) {
  const page = await browser.newPage({ viewport: { width: viewport, height: 900 } });
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(1500);
  // lazy images: scroll through once so heights settle
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, 0);
  });
  const ys = await anchorYs(page);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.close();
  return { ys, height };
}
// A saved copy (bot-blocked source, see extract-page) stands in for the live URL.
const savedCopy = join(folder, "source.html");
const src = await measure(
  existsSync(savedCopy) ? pathToFileURL(resolve(savedCopy)).href : extract.url
);
const loc = await measure(base + localPath);
await browser.close();

// ---- aligned crops ------------------------------------------------------------------------------
const readPng = (p: string) => (existsSync(p) ? PNG.sync.read(readFileSync(p)) : null);
const srcPng = readPng(join(compareDir, String(viewport), "source.png"));
const locPng = readPng(join(compareDir, String(viewport), "local.png"));

// Both crops use the narrower screenshot's width: at 390 the local page can overflow sideways and
// produce a wider PNG, and pixelmatch throws "Image sizes do not match" on unequal sizes.
function crop(png: PNG, y: number, h: number, width = png.width): PNG {
  const out = new PNG({ width, height: h });
  out.data.fill(255);
  const top = Math.max(0, y);
  const rows = Math.max(0, Math.min(h - (top - y), png.height - top));
  if (rows > 0) PNG.bitblt(png, out, 0, top, width, rows, 0, top - y);
  return out;
}

const matched = anchors.map((_, i) => i).filter((i) => src.ys[i] != null && loc.ys[i] != null);
const rows: string[] = ["  #   source y/h        local y/h         Δy     Δh   diff%   first line"];
let sumAbs = 0;
const worst: { i: number; dh: number; diff: number | null }[] = [];
for (const [n, i] of matched.entries()) {
  const next = matched[n + 1];
  const sy = src.ys[i]!;
  const ly = loc.ys[i]!;
  const sh = (next != null ? src.ys[next]! : src.height) - sy;
  const lh = (next != null ? loc.ys[next]! : loc.height) - ly;
  let diff: number | null = null;
  if (srcPng && locPng && sh > 0) {
    const H = Math.max(sh, lh);
    const W = Math.min(srcPng.width, locPng.width);
    const a = crop(srcPng, sy, H, W);
    const b = crop(locPng, ly, H, W);
    const bad = pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.1 });
    diff = (bad / (a.width * a.height)) * 100;
  }
  sumAbs += Math.abs(lh - sh);
  worst.push({ i, dh: lh - sh, diff });
  rows.push(
    `${String(i).padStart(3)}   ${`${sy}/${sh}`.padEnd(16)}  ${`${ly}/${lh}`.padEnd(16)}  ${String(ly - sy).padStart(5)}  ${String(lh - sh).padStart(5)}  ${diff == null ? "   —" : diff.toFixed(1).padStart(5)}   ${anchors[i]}`
  );
}
const unmatched = anchors
  .map((a, i) => ({ a, i }))
  .filter(({ i }) => !matched.includes(i))
  .map(({ a, i }) => `${i}${a ? ` "${a}"` : " (no text)"}`);

console.log(rows.join("\n"));
console.log(
  `\nmatched ${matched.length}/${anchors.length} sections | page height source ${src.height} vs local ${loc.height} (${loc.height - src.height >= 0 ? "+" : ""}${loc.height - src.height}) | sum |Δh| ${sumAbs}px`
);
if (unmatched.length)
  console.log(`unmatched (no text anchor found on one side): ${unmatched.join(", ")}`);
const top = (key: "dh" | "diff") =>
  [...worst]
    .sort((x, y) => Math.abs(y[key] ?? 0) - Math.abs(x[key] ?? 0))
    .slice(0, 3)
    .map((w) => `#${w.i} (${key === "dh" ? `${w.dh}px` : `${w.diff?.toFixed(1)}%`})`)
    .join(", ");
console.log(`biggest height gaps: ${top("dh")}`);
if (srcPng && locPng) console.log(`highest aligned mismatch: ${top("diff")}`);
else
  console.log(
    "(no compare/<viewport>/source.png + local.png found: run compare-page first for diff%)"
  );
