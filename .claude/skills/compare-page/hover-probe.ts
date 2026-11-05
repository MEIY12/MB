/**
 * Hover Probe
 *
 * Finds what changes when the pointer rests on each distinct interactive element of the SOURCE page
 * and writes a report (`hover.md`) plus rest/hover screenshots for the dramatic ones. A saved copy
 * has no scripts, but its CSS `:hover` rules still run, so this works on `source.html` too
 * (JS-driven menus and carousels are the part it cannot see).
 *
 * What it records per element group (same tag + class signature = one group, first one probed):
 *   - changes on the element, its 4 nearest ancestors and up to 40 descendants:
 *     color, background, text-decoration, opacity, transform/scale, shadow, border, filter, rect
 *   - the transition shorthand of whatever changed (duration/easing to copy)
 *   - a pixel diff of the element's box between rest and hover: catches what style diffs miss
 *     (::before/::after overlays, background images, sibling elements). > 6% changed = DRAMATIC
 *   - a DRAMATIC flag when a descendant's opacity moves by >= 0.5 or one gains a dark/light fill:
 *     overlays that fade in, images that fade out to reveal text, captions that appear
 *
 * Usage:
 *   bun run .claude/skills/compare-page/hover-probe.ts <url|file://…> --out .xerox/<host>/<slug> [--viewport 1440] [--max 40]
 *
 * Read `hover.md`, open the DRAMATIC screenshots, and put each finding in the plan's Behaviour
 * column BEFORE the model round: a hover reveal usually needs a content field (teaser, primary link).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import pixelmatch from "pixelmatch";
import { chromium } from "playwright";
import { PNG } from "pngjs";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string" },
    viewport: { type: "string", default: "1440" },
    max: { type: "string", default: "40" },
  },
});
const url = positionals[0];
if (!url || !flags.out) {
  console.error(
    "usage: hover-probe.ts <url|file://…> --out <xerox dir> [--viewport 1440] [--max 40]"
  );
  process.exit(1);
}
const outDir = join(flags.out, "hover");
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(flags.viewport), height: 900 } });
await page.emulateMedia({ reducedMotion: "no-preference" }); // we WANT transitions to run
await page.goto(url, { waitUntil: "load" });
await page.waitForTimeout(1500);
await page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 600) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 100));
  }
  window.scrollTo(0, 0);
});

// Tag every probe candidate (first of each group) in the page; returns [{idx,label}].
const groups = await page.evaluate((max) => {
  const sel =
    "a[href], button, [role=button], summary, input[type=submit], [class*=card] a, [class*=tile] a";
  const seen = new Map<string, Element>();
  for (const el of Array.from(document.querySelectorAll(sel))) {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") continue;
    const sig =
      el.tagName +
      "." +
      String(el.className).split(/\s+/).slice(0, 3).join(".") +
      "|" +
      Math.round(r.width / 40) +
      "x" +
      Math.round(r.height / 20);
    if (!seen.has(sig)) seen.set(sig, el);
  }
  const list = Array.from(seen.values()).slice(0, Number(max));
  list.forEach((el, i) => el.setAttribute("data-hp", String(i)));
  return list.map((el, i) => ({
    idx: i,
    label:
      ((el.textContent || (el as HTMLImageElement).alt || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 32) || el.tagName) +
      " <" +
      el.tagName.toLowerCase() +
      "." +
      String(el.className).split(/\s+/)[0].slice(0, 28) +
      ">",
  }));
}, flags.max);

const snapshot = (idx: number) =>
  page.evaluate((i) => {
    const root = document.querySelector(`[data-hp="${i}"]`) as HTMLElement | null;
    if (!root) return null;
    const nodes: HTMLElement[] = [root];
    let a: HTMLElement | null = root.parentElement;
    for (let k = 0; k < 4 && a; k++, a = a.parentElement) nodes.push(a);
    nodes.push(...(Array.from(root.querySelectorAll("*")).slice(0, 40) as HTMLElement[]));
    const props = [
      "color",
      "backgroundColor",
      "textDecorationLine",
      "opacity",
      "transform",
      "scale",
      "boxShadow",
      "borderTopColor",
      "filter",
    ] as const;
    return nodes.map((n, k) => {
      const cs = getComputedStyle(n);
      const r = n.getBoundingClientRect();
      const o: Record<string, string> = {
        _id: `${k < 5 ? "↑" + k : "↓"}${n.tagName.toLowerCase()}.${String(n.className).split(/\s+/)[0].slice(0, 24)}`,
        _tr: cs.transition.slice(0, 70),
        _rect: `${Math.round(r.width)}x${Math.round(r.height)}`,
      };
      for (const p of props) o[p] = (cs as unknown as Record<string, string>)[p];
      return o;
    });
  }, idx);

const rows: string[] = [];
let n = 0;
for (const g of groups) {
  const loc = page.locator(`[data-hp="${g.idx}"]`);
  try {
    await loc.scrollIntoViewIfNeeded({ timeout: 1500 });
    const box = await loc.boundingBox();
    if (!box || box.y < 0) continue;
    await page.mouse.move(2, 2);
    await page.waitForTimeout(350);
    const before = await snapshot(g.idx);
    const clip = {
      x: Math.max(0, box.x - 8),
      y: Math.max(0, box.y - 8),
      width: Math.min(box.width + 16, 900),
      height: Math.min(box.height + 16, 700),
    };
    const restShot = await page.screenshot({ clip });
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(800);
    const after = await snapshot(g.idx);
    const hoverShot = await page.screenshot({ clip });
    let changedPct = 0;
    try {
      const a = PNG.sync.read(restShot);
      const b = PNG.sync.read(hoverShot);
      if (a.width === b.width && a.height === b.height)
        changedPct =
          (pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.15 }) /
            (a.width * a.height)) *
          100;
    } catch {
      /* ignore */
    }
    if (!before || !after) continue;
    const diffs: string[] = [];
    let dramatic = false;
    before.forEach((b, i) => {
      const a = after[i];
      if (!a) return;
      const ch = Object.keys(b).filter((k) => !k.startsWith("_") && b[k] !== a[k]);
      if (b._rect !== a._rect) ch.push("_rect");
      if (!ch.length) return;
      for (const k of ch) {
        if (k === "opacity" && Math.abs(Number(a[k]) - Number(b[k])) >= 0.5 && i > 4)
          dramatic = true;
        if (
          k === "backgroundColor" &&
          i > 4 &&
          /rgba?\(\d+, \d+, \d+, (0\.\d+|1)\)|rgb\(/.test(a[k]) &&
          /, 0\)$/.test(b[k])
        )
          dramatic = true;
      }
      diffs.push(
        `    ${b._id}: ` +
          ch
            .map((k) => `${k}: ${k === "_rect" ? b._rect + " → " + a._rect : b[k] + " → " + a[k]}`)
            .join("; ") +
          (b._tr && !b._tr.startsWith("all 0s") ? `  [transition ${b._tr}]` : "")
      );
    });
    if (changedPct > 6) dramatic = true;
    if (!diffs.length && !dramatic) {
      rows.push(`- ${g.label}: no change`);
      continue;
    }
    if (!diffs.length)
      diffs.push(
        `    (no style change on the element or its descendants; pixels changed ${changedPct.toFixed(0)}%: a pseudo-element or sibling overlay)`
      );
    n++;
    let shots = "";
    if (dramatic) {
      const base = `${String(n).padStart(2, "0")}`;
      writeFileSync(join(outDir, `${base}-rest.png`), restShot);
      writeFileSync(join(outDir, `${base}-hover.png`), hoverShot);
      shots = `\n    DRAMATIC (${changedPct.toFixed(0)}% of pixels) → ${join(outDir, base + "-rest.png")} | ${join(outDir, base + "-hover.png")}`;
    }
    rows.push(
      `- ${g.label}:\n${diffs.slice(0, 8).join("\n")}${diffs.length > 8 ? `\n    … +${diffs.length - 8} more` : ""}${shots}`
    );
  } catch {
    rows.push(`- ${g.label}: not probed (not hoverable in view)`);
  }
}
await browser.close();

const md = `# Hover probe: ${url} @${flags.viewport}\n\nGroups probed: ${groups.length}. Elements not listed as "no change" have a :hover effect.\nJS-driven menus/carousels are invisible to this probe; grep the markup before calling one absent.\n\n${rows.join("\n")}\n`;
writeFileSync(join(outDir, "hover.md"), md);
console.log(md);
console.log(`Wrote ${join(outDir, "hover.md")}`);
