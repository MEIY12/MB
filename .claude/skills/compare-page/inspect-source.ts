/**
 * Inspect Source — measure a section of the SOURCE page so briefs and CSS use numbers, not eyeballing.
 *
 * Usage (repo root):
 *   bun run .claude/skills/compare-page/inspect-source.ts "<text inside the section>" --src <url|file.html> [--depth 3] [--width 1440]
 *
 * Finds the smallest element containing the text, prints it and its `depth` nearest ancestors
 * (rect, position, background / gradient, radius, shadow, padding, margin, display), then every
 * visible heading / paragraph / link / image / svg / video beneath the outermost one with rect
 * (relative to it), font size / weight / line-height / colour, radius and background.
 * Also useful: run it on a heading to see whether a section is `position: sticky` or sits on a
 * gradient wrapper, and `getComputedStyle(...).opacity` (0 = a scroll-reveal that a saved copy never ran).
 */
import { resolve } from "node:path";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const flag = (n: string, d?: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
const needle = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
const srcArg = flag("src");
if (!needle || !srcArg) {
  console.error(
    'Usage: inspect-source.ts "<text>" --src <url|file.html> [--depth 3] [--width 1440]'
  );
  process.exit(1);
}
const url = /^(https?|file):/.test(srcArg) ? srcArg : `file://${resolve(srcArg)}`;
const depth = Number(flag("depth", "3"));
const width = Number(flag("width", "1440"));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height: 900 } });
await page.goto(url, { waitUntil: "load" });
await page.waitForTimeout(1500);
const out = await page.evaluate(
  ([needle, depth]) => {
    const all = [...document.querySelectorAll("body *")] as HTMLElement[];
    const hit = all.filter((e) => (e.textContent || "").includes(needle as string)).pop();
    if (!hit) return "not found";
    const info = (e: HTMLElement) => {
      const r = e.getBoundingClientRect(),
        c = getComputedStyle(e);
      return `${e.tagName}.${(e.className || "").toString().slice(0, 40)} x${Math.round(r.left)} y${Math.round(r.top + scrollY)} w${Math.round(r.width)} h${Math.round(r.height)} pos:${c.position}${c.position === "sticky" ? " top:" + c.top : ""} op:${c.opacity} bg:${c.backgroundImage !== "none" ? c.backgroundImage.slice(0, 140) : c.backgroundColor} r:${c.borderRadius} sh:${c.boxShadow.slice(0, 60)} pad:${c.padding} mar:${c.margin} disp:${c.display}`;
    };
    const lines: string[] = [];
    let e: HTMLElement | null = hit;
    for (let i = 0; i <= (depth as number) && e; i++, e = e.parentElement)
      lines.push(`^${i} ` + info(e));
    let top: HTMLElement = hit;
    for (let i = 0; i < (depth as number) && top.parentElement; i++) top = top.parentElement;
    const r0 = top.getBoundingClientRect();
    const kids = [...top.querySelectorAll("h1,h2,h3,h4,p,a,button,img,svg,span,video")]
      .filter((k) => {
        const r = k.getBoundingClientRect();
        return r.width > 6 && r.height > 6 && (k.tagName !== "SPAN" || k.children.length === 0);
      })
      .slice(0, 40) as HTMLElement[];
    for (const k of kids) {
      const r = k.getBoundingClientRect(),
        c = getComputedStyle(k);
      lines.push(
        `  ${k.tagName} x${Math.round(r.left - r0.left)} y${Math.round(r.top - r0.top)} w${Math.round(r.width)} h${Math.round(r.height)} fs${c.fontSize} fw${c.fontWeight} lh${c.lineHeight} col${c.color} op${c.opacity} r:${c.borderRadius} bg:${c.backgroundColor} "${(k.textContent || "").trim().slice(0, 30)}"`
      );
    }
    return lines.join("\n");
  },
  [needle, depth] as [string, number]
);
console.log(out);
await browser.close();
