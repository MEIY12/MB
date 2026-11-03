// Rows from extract-page/article-body.ts -> Contentful rich text (headings, inline links/bold/italic, lists,
// blockquotes, tables, embedded entries). `split()` is palmata-blog specific (TL;DR section, `.blog-post-body`,
// `.blog-embedded-cta`): copy and adapt the selectors for another site.
import { readFileSync } from "node:fs";

type Row = {
  t: string;
  y: number;
  html?: string;
  text?: string;
  items?: string[];
  rows?: string[][];
  cls?: string;
  href?: string;
  alt?: string;
};
export const loadRows = (dir: string): Row[] =>
  JSON.parse(readFileSync(`${dir}/body.json`, "utf8")).rows;

const dec = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");

type Mark = { type: string };
/** Inline HTML (a, b/strong, i/em, span) -> text / hyperlink nodes. */
export function inline(html: string, baseMarks: Mark[] = []): any[] {
  const out: any[] = [];
  const marks: Mark[] = [...baseMarks];
  let href: string | null = null;
  let buf: any[] | null = null;
  const push = (value: string) => {
    if (!value) return;
    const node = { nodeType: "text", value: dec(value), marks: [...marks], data: {} };
    (buf ?? out).push(node);
  };
  for (const tok of html.split(/(<[^>]+>)/g)) {
    if (!tok) continue;
    if (!tok.startsWith("<")) {
      push(tok);
      continue;
    }
    const tag = tok.replace(/[<>/]/g, " ").trim().split(/\s+/)[0].toLowerCase();
    const closing = tok.startsWith("</");
    if (tag === "b" || tag === "strong")
      closing
        ? marks.splice(
            marks.findIndex((m) => m.type === "bold"),
            1
          )
        : marks.push({ type: "bold" });
    else if (tag === "i" || tag === "em")
      closing
        ? marks.splice(
            marks.findIndex((m) => m.type === "italic"),
            1
          )
        : marks.push({ type: "italic" });
    else if (tag === "a") {
      if (closing) {
        out.push({ nodeType: "hyperlink", data: { uri: href }, content: buf });
        buf = null;
        href = null;
      } else {
        href = /href="([^"]*)"/.exec(tok)?.[1] ?? "#";
        buf = [];
      }
    }
  }
  return out;
}

const para = (html: string) => ({ nodeType: "paragraph", data: {}, content: inline(html) });
const listItem = (html: string) => ({ nodeType: "list-item", data: {}, content: [para(html)] });
const stripWrap = (s: string) => s.replace(/<\/?(p|span)[^>]*>/g, "");

export const heading = (level: 2 | 3, text: string) => ({
  nodeType: `heading-${level}`,
  data: {},
  content: [{ nodeType: "text", value: text, marks: [], data: {} }],
});
export const embed = (id: string) => ({
  nodeType: "embedded-entry-block",
  data: { target: { sys: { type: "Link", linkType: "Entry", id } } },
  content: [],
});

/** Converts probe rows to rich-text block nodes. Wrapper divs and empty paragraphs are skipped. */
export function toBlocks(rows: Row[]): any[] {
  const out: any[] = [];
  for (const r of rows) {
    if (r.t === "h2") out.push(heading(2, r.text!));
    else if (r.t === "h3") out.push(heading(3, r.text!));
    else if (r.t === "p" && r.html && r.html.replace(/<[^>]+>/g, "").trim()) out.push(para(r.html));
    else if (r.t === "ul" || r.t === "ol")
      out.push({
        nodeType: r.t === "ul" ? "unordered-list" : "ordered-list",
        data: {},
        content: r.items!.map((i) => listItem(stripWrap(i))),
      });
    else if (r.t === "blockquote")
      out.push({
        nodeType: "blockquote",
        data: {},
        content: [
          {
            nodeType: "paragraph",
            data: {},
            content: [{ nodeType: "text", value: r.text!, marks: [], data: {} }],
          },
        ],
      });
    else if (r.t === "table") {
      const cell = (type: string, text: string) => ({
        nodeType: type,
        data: {},
        content: [
          {
            nodeType: "paragraph",
            data: {},
            content: [{ nodeType: "text", value: text, marks: [], data: {} }],
          },
        ],
      });
      out.push({
        nodeType: "table",
        data: {},
        content: r.rows!.map((cells, i) => ({
          nodeType: "table-row",
          data: {},
          content: cells.map((c) => cell(i === 0 ? "table-header-cell" : "table-cell", c)),
        })),
      });
    }
  }
  return out;
}

export const document = (content: any[]) => ({ nodeType: "document", data: {}, content });

/** Splits a post's rows into TL;DR rows, body rows and the embedded CTA rows. */
export function split(rows: Row[]) {
  const tldrStart = rows.findIndex((r) => r.t === "h2" && r.text === "TL;DR");
  const proseIdx = rows.findIndex((r) => r.cls?.includes("blog-post-body"));
  const ctaIdx = rows.findIndex((r) => r.t === "<aside>" && r.cls?.includes("blog-embedded-cta"));
  const shareIdx = rows.findIndex((r) => r.t === "p" && r.html === "Share this article");
  const cta = rows.slice(ctaIdx, shareIdx);
  return {
    tldr: rows.slice(tldrStart + 1, proseIdx),
    body: rows.slice(proseIdx + 1, ctaIdx),
    cta: {
      heading: cta.find((r) => r.t === "h3")!.text!,
      body: cta.find((r) => r.t === "p" && r.html)!.html!,
      label: cta.find((r) => r.t === "a")!.text!,
    },
  };
}
