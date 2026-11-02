/**
 * Image Sheet Script
 *
 * Renders numbered contact sheets of the content images in extract.json, so you can SEE which
 * image is which instead of guessing from alt text (many logos and icons have none). The number on
 * each tile is the global index into `extract.images[]`, i.e. exactly what `x.mwAt(n)` /
 * `x.assetAt(n)` in `.claude/skills/xerox-page/lib/cma.ts` take.
 *
 * Each tile shows: index, alt text, displayed size on the source page (w×h), natural size, and, for
 * images revealed by clicking a tab/row, the control's label. Skipped images (tracking pixels,
 * mega-menu icons) are left out; pass --all to include them.
 *
 * Writes <folder>/images-sheet-1.png, -2.png, … (40 tiles each) and prints the paths to Read.
 *
 * Usage:
 *   bun run .claude/skills/extract-page/image-sheet.ts .xerox/<host>/<slug> [--all]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const folder = process.argv[2];
if (!folder) {
  console.error("Usage: image-sheet.ts <xerox folder> [--all]");
  process.exit(1);
}
const all = process.argv.includes("--all");
type Img = {
  src: string;
  alt?: string;
  kind: string;
  source?: string;
  rect?: { w: number; h: number };
  natural?: { w: number; h: number };
  fromPanel?: string;
};
const images = (JSON.parse(readFileSync(join(folder, "extract.json"), "utf8")) as { images: Img[] })
  .images;

const tiles = images
  .map((img, index) => ({ img, index }))
  .filter(({ img }) => all || img.kind !== "skipped");
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const PER_SHEET = 40;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
mkdirSync(folder, { recursive: true });
const written: string[] = [];

for (let sheet = 0; sheet * PER_SHEET < tiles.length; sheet++) {
  const chunk = tiles.slice(sheet * PER_SHEET, (sheet + 1) * PER_SHEET);
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;padding:12px;font:12px/1.3 system-ui;background:#fff;display:grid;grid-template-columns:repeat(8,1fr);gap:10px}
    .t{border:1px solid #ccd;border-radius:6px;padding:6px;overflow:hidden}
    .i{height:110px;display:flex;align-items:center;justify-content:center;
       background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/16px 16px}
    .i img{max-width:100%;max-height:100%;object-fit:contain}
    b{font-size:20px;color:#c0392b} .m{color:#555;word-break:break-word}
  </style>${chunk
    .map(
      ({ img, index }) => `<div class="t"><b>${index}</b>
        <div class="i"><img src="${esc(img.src)}"></div>
        <div class="m">${esc((img.alt || "(no alt)").slice(0, 38))}</div>
        <div class="m">${img.rect ? `${img.rect.w}×${img.rect.h}` : ""}${img.natural?.w ? ` · nat ${img.natural.w}×${img.natural.h}` : ""}${img.source === "raster" ? " · raster" : ""}</div>
        ${img.fromPanel ? `<div class="m">tab: ${esc(img.fromPanel.slice(0, 24))}</div>` : ""}</div>`
    )
    .join("")}`;
  const htmlPath = resolve(folder, `images-sheet-${sheet + 1}.html`);
  writeFileSync(htmlPath, html);
  await page.goto(`file://${htmlPath}`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForTimeout(1500);
  const png = resolve(folder, `images-sheet-${sheet + 1}.png`);
  await page.screenshot({ path: png, fullPage: true });
  written.push(png);
}
await browser.close();
console.log(written.join("\n"));
