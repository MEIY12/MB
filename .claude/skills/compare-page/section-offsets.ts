/**
 * Section Offsets Script
 *
 * Prints, for each section of the SOURCE page (from extract.json), the matching
 * section of the LOCAL page with top (y) and height (h) side by side plus the
 * deltas. Use it after compare-page: the pixel diff says "something is off at
 * y=2400"; this says "the Customers section is 60px short and starts 34px late",
 * which is the number you actually need to fix.
 *
 * Matching is by text: the first line of each source section is searched for in
 * the local page's top-level section elements. Sections that can't be matched
 * (empty spacer divs, art-only blocks) are listed as "—".
 *
 * Usage:
 *   bun run .claude/skills/compare-page/section-offsets.ts <localPath> <extract.json | folder> [--base=http://localhost:3000]
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const [localPath, input] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const base = process.argv.find((a) => a.startsWith("--base="))?.slice(7) ?? "http://localhost:3000";
if (!localPath || !input) {
  console.error("Usage: section-offsets.ts <localPath> <extract.json | folder> [--base=URL]");
  process.exit(1);
}
const extractPath = statSync(input).isDirectory() ? join(input, "extract.json") : input;
const extract = JSON.parse(readFileSync(extractPath, "utf8")) as {
  sections: { rect: { y: number; h: number }; text: string }[];
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(base + localPath, { waitUntil: "load", timeout: 60_000 });
await page.waitForTimeout(1500);

// Local sections: wrappers differ between sites, so instead of mirroring the extractor's descent,
// pick the element under <main> with the most stacked, near-full-width children (the page's
// section list), then prepend siblings that sit above it on the way up (e.g. a hero band).
const local = await page.evaluate(() => {
  const main = document.querySelector("main") ?? document.body;
  const box = (el: Element) => (el.firstElementChild ?? el).getBoundingClientRect();
  const vis = (el: Element) =>
    !/^(SCRIPT|STYLE|NOSCRIPT|LINK)$/.test(el.tagName) && box(el).height > 20;
  let best: Element = main;
  let bestCount = 0;
  main.querySelectorAll("*").forEach((el) => {
    const kids = [...el.children].filter(vis);
    const w = el.getBoundingClientRect().width;
    const wide = kids.filter((k) => box(k).width >= w * 0.6);
    if (wide.length > bestCount && wide.length === kids.length) {
      best = el;
      bestCount = wide.length;
    }
  });
  const list = [...best.children].filter(vis);
  for (let cur: Element | null = best; cur && cur !== main; cur = cur.parentElement) {
    const above = [...(cur.parentElement?.children ?? [])]
      .filter(
        (sib) =>
          sib !== cur &&
          vis(sib) &&
          sib.getBoundingClientRect().top <= cur!.getBoundingClientRect().top
      )
      .filter((sib) => !/^(H1|H2)$/.test(sib.tagName));
    list.unshift(...above);
  }
  return list.map((el) => {
    const r = box(el);
    return {
      y: Math.round(r.y + scrollY),
      h: Math.round(r.height),
      text: (el as HTMLElement).innerText.replace(/\s+/g, " ").trim().slice(0, 4000),
    };
  });
});
await browser.close();

const norm = (t: string) => t.replace(/\s+/g, " ").trim().toLowerCase();
const rows: string[] = ["  #   source y/h        local y/h         Δy     Δh   first line"];
const used = new Set<number>();
extract.sections.forEach((s, i) => {
  const first = norm(s.text.split("\n").find((l) => l.trim().length > 6) ?? "").slice(0, 28);
  const j = first ? local.findIndex((l, k) => !used.has(k) && norm(l.text).includes(first)) : -1;
  if (j < 0) {
    rows.push(
      `${String(i).padStart(3)}   ${`${s.rect.y}/${s.rect.h}`.padEnd(16)}  —                                  ${first}`
    );
    return;
  }
  used.add(j);
  const l = local[j];
  rows.push(
    `${String(i).padStart(3)}   ${`${s.rect.y}/${s.rect.h}`.padEnd(16)}  ${`${l.y}/${l.h}`.padEnd(16)}  ${String(l.y - s.rect.y).padStart(5)}  ${String(l.h - s.rect.h).padStart(5)}   ${first}`
  );
});
console.log(rows.join("\n"));
