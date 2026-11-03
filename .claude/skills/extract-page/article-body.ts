/**
 * Article body probe: walks the <article> (or <main>) and writes a flat list of rows (headings, paragraphs
 * with inline HTML, lists, tables, blockquotes, links, images) with their y, to <out>.json. extract-page's
 * section text is capped and loses structure; this keeps what a rich-text body needs. Feed the rows to
 * `.claude/skills/xerox-page/lib/richtext.ts` (rows -> Contentful rich text).
 *
 * Usage: bun run .claude/skills/extract-page/article-body.ts <url> <out.json>
 */
import { chromium } from "playwright";

const [url, out] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(url, { waitUntil: "networkidle" });
await p.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 600) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 80));
  }
});
const data = await p.evaluate(() => {
  const root = document.querySelector("article") || document.querySelector("main")!;
  const rows: any[] = [];
  const walk = (el: Element) => {
    for (const c of Array.from(el.children)) {
      const t = c.tagName.toLowerCase();
      const r = c.getBoundingClientRect();
      const y = Math.round(r.top + scrollY);
      if (/^h[1-6]$/.test(t)) rows.push({ t, y, text: c.textContent!.trim() });
      else if (t === "p")
        rows.push({
          t,
          y,
          html: c.innerHTML.replace(/ class="[^"]*"/g, "").replace(/ style="[^"]*"/g, ""),
        });
      else if (t === "ul" || t === "ol")
        rows.push({
          t,
          y,
          items: Array.from(c.children).map((li) => li.innerHTML.replace(/ class="[^"]*"/g, "")),
        });
      else if (t === "table")
        rows.push({
          t,
          y,
          rows: Array.from(c.querySelectorAll("tr")).map((tr) =>
            Array.from(tr.children).map((td) => td.textContent!.trim())
          ),
        });
      else if (t === "img")
        rows.push({
          t,
          y,
          src: (c as HTMLImageElement).currentSrc,
          alt: (c as HTMLImageElement).alt,
          w: Math.round(r.width),
          h: Math.round(r.height),
        });
      else if (t === "blockquote") rows.push({ t, y, text: c.textContent!.trim() });
      else if (t === "a" || t === "button")
        rows.push({ t, y, text: c.textContent!.trim(), href: (c as HTMLAnchorElement).href });
      else if (t === "script" || t === "style" || t === "svg") {
      } else {
        if (c.children.length) {
          rows.push({
            t: "<" + t + ">",
            y,
            cls: c.className.toString().slice(0, 60),
            w: Math.round(r.width),
            h: Math.round(r.height),
          });
          walk(c);
        } else if (c.textContent!.trim()) rows.push({ t, y, text: c.textContent!.trim() });
      }
    }
  };
  walk(root);
  return { h: document.documentElement.scrollHeight, rows };
});
await Bun.write(out, JSON.stringify(data, null, 1));
console.log(data.h, data.rows.length);
await b.close();
