/**
 * Shared page measurement for check.ts and tweak.ts (not run directly).
 *
 * One place that knows how to (1) load a page and scroll it so lazy images settle, (2) read the y of
 * every heading, the page height and (optionally) the box of every text node / image, (3) match
 * source headings to local ones and score the drift, and (4) cache the SOURCE side on disk, so a
 * fix loop only re-measures localhost. Cached source numbers are also a stable baseline: a live
 * source can change height between loads.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser, Page } from "playwright";

export type Box = { x: number; y: number; w: number; h: number };
export type Measure = {
  url: string;
  headings: [text: string, y: number][];
  height: number;
  boxes: Record<string, Box>;
};

/** Loads `url`, scrolls to the very bottom (lazy images change the height), returns to the top. */
export async function load(page: Page, url: string) {
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  // "networkidle" never fires on pages with beacons or video, so it is a bounded courtesy wait.
  await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
  await page.waitForTimeout(600);
  await page.evaluate(async () => {
    // Re-read scrollHeight each step: it grows as lazy images load. Capped for infinite scroll.
    for (let y = 0; y < document.documentElement.scrollHeight && y < 60_000; y += 600) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 100));
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(800);
}

/** Reads headings (main-only, outside <aside>, so sticky sidebars don't add copies), height, boxes. */
export async function measure(page: Page, url: string, withBoxes = false): Promise<Measure> {
  const m = await page.evaluate((withBoxes) => {
    const norm = (s: string | null) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, 38);
    const sel = document.querySelector("main") ? "main h1,main h2,main h3" : "h1,h2,h3";
    const headings = [...document.querySelectorAll(sel)]
      .filter((h) => !h.closest("aside") && h.getBoundingClientRect().height > 5)
      .map((h) => [norm(h.textContent), Math.round(h.getBoundingClientRect().top + scrollY)]);
    const boxes: Record<string, { x: number; y: number; w: number; h: number }> = {};
    if (withBoxes)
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
        if (key.length < 4 || key in boxes) return;
        boxes[key] = {
          x: Math.round(r.x),
          y: Math.round(r.y + scrollY),
          w: Math.round(r.width),
          h: Math.round(r.height),
        };
      });
    return { headings, height: document.documentElement.scrollHeight, boxes };
  }, withBoxes);
  return { url, headings: m.headings as [string, number][], height: m.height, boxes: m.boxes };
}

/**
 * Source measurement with an on-disk cache at `<out>/<width>/source-measure.json`.
 * Re-measures when `refresh` is set, the URL changed, or boxes are wanted but weren't cached.
 * `cache: false` never reads or writes (use it when several agents share one out dir).
 */
export async function sourceMeasure(
  browser: Browser,
  url: string,
  width: number,
  opts: { out: string; refresh?: boolean; boxes?: boolean; cache?: boolean }
): Promise<Measure> {
  const file = join(opts.out, String(width), "source-measure.json");
  const useCache = opts.cache !== false;
  if (useCache && !opts.refresh && existsSync(file)) {
    const cached = JSON.parse(readFileSync(file, "utf8")) as Measure;
    if (cached.url === url && (!opts.boxes || Object.keys(cached.boxes).length > 0)) return cached;
  }
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width, height: width < 600 ? 844 : 900 },
  });
  await load(page, url);
  const m = await measure(page, url, opts.boxes);
  await page.close();
  if (useCache) {
    mkdirSync(join(opts.out, String(width)), { recursive: true });
    writeFileSync(file, JSON.stringify(m));
  }
  return m;
}

/** Matches source headings to local ones by text (first unused hit) and scores the drift. */
export function diffHeadings(src: Measure, loc: Measure) {
  const used = new Set<number>();
  let prev = 0;
  let lastDrift = 0;
  let sumAbsStep = 0;
  let maxAbsStep = 0;
  let missing = 0;
  const rows = src.headings.map(([text, sy]) => {
    const i = loc.headings.findIndex(([t], j) => !used.has(j) && t === text);
    if (i < 0) {
      missing++;
      return {
        text,
        sy,
        ly: null as number | null,
        drift: null as number | null,
        step: null as number | null,
      };
    }
    used.add(i);
    const ly = loc.headings[i][1];
    const drift = ly - sy;
    const step = drift - prev;
    prev = lastDrift = drift;
    sumAbsStep += Math.abs(step);
    maxAbsStep = Math.max(maxAbsStep, Math.abs(step));
    return { text, sy, ly, drift, step };
  });
  return {
    rows,
    missing,
    extraLocal: loc.headings.length - used.size,
    lastDrift,
    sumAbsStep,
    maxAbsStep,
    heightDelta: loc.height - src.height,
  };
}

/** Text/images whose left edge, width or height differ from the source (see align-audit.ts). */
export function diffBoxes(src: Measure, loc: Measure) {
  const rows: string[] = [];
  for (const [key, s] of Object.entries(src.boxes)) {
    const l = loc.boxes[key];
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
  return rows.sort();
}

export const toLocalUrl = (p: string) => (p.startsWith("http") ? p : `http://localhost:3000${p}`);
