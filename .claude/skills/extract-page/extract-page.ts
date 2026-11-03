/**
 * Extract Page Script
 *
 * Opens a URL in headless Chromium and dumps everything the other xerox-page
 * steps need into `.xerox/<host>/extract.json`: classified images, computed
 * theme (colors + fonts), top-level section structure, site chrome links and
 * page metadata. Deterministic — no Contentful access, no writes outside .xerox/.
 *
 * Usage:
 *   bun run .claude/skills/extract-page/extract-page.ts <url> [outDir] [--root "<css selector>"]
 *
 * --root: the element whose direct children are the page's sections. Default is `main`
 * (or `body`), descending through single-child wrappers. Pass it when the default picks
 * the wrong container (no <main>, a page-wide wrapper with many children, a layout shell).
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const rootFlag = args.indexOf("--root");
const rootSelector = rootFlag > -1 ? args.splice(rootFlag, 2)[1] : undefined;
const url = args[0];
if (!url) {
  console.error(
    'Usage: bun run .claude/skills/extract-page/extract-page.ts <url> [outDir] [--root "<css selector>"]'
  );
  process.exit(1);
}

const { hostname, pathname } = new URL(url);
const slug = pathname.replace(/^\/|\/$/g, "").replace(/\//g, "-") || "home";
const outDir = args[1] ?? join(".xerox", hostname, slug);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
// "networkidle" never fires on pages with chat widgets, analytics beacons or video, so don't let
// it be the gate: load first, then give the network a bounded chance to settle.
await page.goto(url, { waitUntil: "load", timeout: 60_000 });
await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});

// Scroll through the page so lazy-loaded images resolve, then return to top.
await page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 600) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 120));
  }
  window.scrollTo(0, 0);
});
await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});

// Runs in the browser. Kept self-contained: no imports, no outer-scope references.
if (rootSelector && !(await page.$(rootSelector)))
  console.warn(`--root "${rootSelector}" matched nothing; falling back to main/body.`);

const data = await page.evaluate((rootSel) => {
  const abs = (u: string) => {
    try {
      return new URL(u, location.href).href;
    } catch {
      return "";
    }
  };
  const rectOf = (el: Element) => {
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      y: Math.round(r.y + scrollY),
      w: Math.round(r.width),
      h: Math.round(r.height),
    };
  };
  const within = (el: Element, sel: string) => !!el.closest(sel);

  // ---- Images ----------------------------------------------------------
  type Img = {
    src: string;
    alt: string;
    kind: "content" | "logo" | "skipped";
    reason?: string;
    rect: ReturnType<typeof rectOf>;
    source: "img" | "background";
    caption?: string;
    /** Intrinsic pixel size of an <img> (SVGs: authored size; rasters are often 2x the displayed rect). */
    natural?: { w: number; h: number };
  };
  const images: Img[] = [];
  const seen = new Set<string>();
  const push = (img: Img) => {
    if (!img.src || img.src.startsWith("data:") || seen.has(img.src)) return;
    seen.add(img.src);
    images.push(img);
  };
  const classify = (
    el: Element,
    src: string,
    rect: ReturnType<typeof rectOf>,
    alt: string
  ): Pick<Img, "kind" | "reason"> => {
    const hidden = rect.w === 0 && rect.h === 0;
    if (!hidden && (rect.w <= 2 || rect.h <= 2))
      return { kind: "skipped", reason: "tracking pixel" };
    // Match the HOST only: a filename like "Analytics.svg" is content, not tracking.
    let host = "";
    try {
      host = new URL(src).hostname;
    } catch {}
    if (
      /(pixel|beacon|doubleclick|googleads|google-analytics|googletagmanager)/i.test(host) ||
      /facebook\.com\/tr/i.test(src)
    )
      return { kind: "skipped", reason: "tracking/ad host" };
    // Hidden images are usually inactive tab/accordion/carousel slides (real content): keep them.
    if (hidden)
      return within(el, "header, nav, footer, [role=banner]")
        ? { kind: "skipped", reason: "hidden chrome/mega-menu" }
        : { kind: "content" };
    const inChrome = within(el, "header, nav, [role=banner]");
    const looksLogo = /logo|brand/i.test(`${src} ${alt} ${(el as HTMLElement).className ?? ""}`);
    if (inChrome && looksLogo) return { kind: "logo" };
    if (/\.svg(\?|$)/i.test(src) && (rect.w < 16 || rect.h < 16))
      return { kind: "skipped", reason: "tiny svg icon" };
    if (!/\.svg(\?|$)/i.test(src) && rect.w < 24 && rect.h < 24)
      return { kind: "skipped", reason: "icon-sized" };
    if (within(el, "footer") && looksLogo)
      return { kind: "skipped", reason: "footer logo duplicate" };
    return { kind: "content" };
  };
  document.querySelectorAll("img").forEach((el) => {
    const src = abs(el.currentSrc || el.src);
    const rect = rectOf(el);
    const alt = el.alt ?? "";
    const caption = el.closest("figure")?.querySelector("figcaption")?.textContent?.trim();
    push({
      src,
      alt,
      rect,
      source: "img",
      caption,
      natural: { w: el.naturalWidth, h: el.naturalHeight },
      ...classify(el, src, rect, alt),
    });
  });
  document.querySelectorAll("*").forEach((el) => {
    const bg = getComputedStyle(el).backgroundImage;
    const m = bg.match(/url\(["']?([^"')]+)["']?\)/);
    if (!m) return;
    const src = abs(m[1]);
    const rect = rectOf(el);
    push({
      src,
      alt: el.getAttribute("aria-label") ?? "",
      rect,
      source: "background",
      ...classify(el, src, rect, ""),
    });
  });

  // ---- Theme -----------------------------------------------------------
  const tally = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
  const bgs = new Map<string, number>();
  const texts = new Map<string, number>();
  const fonts = new Map<string, number>();
  document.querySelectorAll("body *").forEach((el) => {
    const cs = getComputedStyle(el);
    if (cs.backgroundColor !== "rgba(0, 0, 0, 0)") tally(bgs, cs.backgroundColor);
    if (
      el.childNodes.length &&
      [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim())
    ) {
      tally(texts, cs.color);
      tally(fonts, cs.fontFamily);
    }
  });
  const top = (m: Map<string, number>, n = 6) =>
    [...m.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([value, count]) => ({ value, count }));
  const style = (sel: string, props: string[]) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const cs = getComputedStyle(el);
    return Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)]));
  };
  // Filled CTAs (buttons and button-like links with a solid background), aggregated by
  // background color and weighted by visible on-screen area. This is what identifies the
  // brand color when generic "button" selectors miss or are transparent.
  const ctaByBg = new Map<
    string,
    { bg: string; color: string; radius: string; area: number; count: number }
  >();
  document.querySelectorAll("a, button, [role=button], input[type=submit]").forEach((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const visible =
      r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
    const filled =
      cs.backgroundColor !== "rgba(0, 0, 0, 0)" && !/\/ 0\)|, 0\)$/.test(cs.backgroundColor);
    const buttonLike =
      el.tagName === "BUTTON" ||
      el.getAttribute("role") === "button" ||
      /btn|button|cta/i.test((el as HTMLElement).className?.toString() ?? "") ||
      (cs.paddingLeft !== "0px" && cs.paddingTop !== "0px");
    if (!visible || !filled || !buttonLike || r.width > 700) return;
    const entry = ctaByBg.get(cs.backgroundColor) ?? {
      bg: cs.backgroundColor,
      color: cs.color,
      radius: cs.borderRadius,
      area: 0,
      count: 0,
    };
    entry.area += Math.round(r.width * r.height);
    entry.count += 1;
    ctaByBg.set(cs.backgroundColor, entry);
  });
  const ctas = [...ctaByBg.values()].sort((a, b) => b.area - a.area).slice(0, 8);

  const theme = {
    ctas,
    body: style("body", ["background-color", "color", "font-family", "font-size", "line-height"]),
    h1: style("h1", ["font-family", "font-weight", "font-size", "color", "letter-spacing"]),
    h2: style("h2", ["font-family", "font-weight", "font-size", "color"]),
    link: style("main a, a", ["color", "text-decoration-line"]),
    button: style("button, a[class*=btn], a[class*=button], [role=button]", [
      "background-color",
      "color",
      "border-radius",
      "font-family",
      "font-weight",
    ]),
    topBackgrounds: top(bgs),
    topTextColors: top(texts),
    topFontFamilies: top(fonts, 4),
    fontFacesLoaded: [...document.fonts]
      .filter((f) => f.status === "loaded")
      .map((f) => `${f.family} ${f.weight}`),
  };

  // ---- Sections --------------------------------------------------------
  // Descend through single-child wrapper divs (e.g. #__next, #root) to reach the real sections.
  const visible = (el: Element) =>
    !/^(SCRIPT|STYLE|NOSCRIPT|LINK)$/.test(el.tagName) && rectOf(el).h > 20;
  let root: Element =
    (rootSel ? document.querySelector(rootSel) : null) ??
    document.querySelector("main") ??
    document.body;
  while ([...root.children].filter(visible).length === 1 && root.children.length < 4)
    root = [...root.children].filter(visible)[0];
  const sections = [...root.children].filter(visible).map((el) => ({
    tag: el.tagName.toLowerCase(),
    className: (el as HTMLElement).className?.toString().slice(0, 120) ?? "",
    rect: rectOf(el),
    headings: [...el.querySelectorAll("h1,h2,h3,h4")]
      .map((h) => h.textContent?.trim())
      .filter(Boolean),
    text: (el as HTMLElement).innerText?.trim().slice(0, 8000) ?? "",
    imageCount: el.querySelectorAll("img").length,
    // Video / audio / third-party embeds. These are NOT images: if a section has one, the plan
    // must name what it is ("video") and ask about a type for it (xerox-page, hard stop 1).
    media: [...el.querySelectorAll("video, audio, iframe")].map((m) => ({
      kind: m.tagName.toLowerCase(),
      src: (m as HTMLMediaElement).currentSrc || m.getAttribute("src") || "",
      poster: m.getAttribute("poster") ?? "",
      ...rectOf(m),
    })),
    links: [...el.querySelectorAll("a")]
      .slice(0, 40)
      .map((a) => ({ text: a.textContent?.trim() ?? "", href: abs(a.getAttribute("href") ?? "") })),
    background: getComputedStyle(el).backgroundColor,
    // Colored surfaces inside the section (cards, panels, bands): sample these instead of
    // eyeballing screenshots. Transparent and tiny elements are skipped.
    surfaces: [...el.querySelectorAll("*")]
      .map((child) => {
        const cs = getComputedStyle(child);
        const r = rectOf(child);
        return { color: cs.backgroundColor, radius: cs.borderRadius, ...r };
      })
      .filter(
        (s) => s.color !== "rgba(0, 0, 0, 0)" && s.color !== "transparent" && s.w * s.h >= 20_000
      )
      .slice(0, 10),
  }));

  // ---- Chrome + meta ---------------------------------------------------
  const linksOf = (sel: string) =>
    [...document.querySelectorAll(`${sel} a`)]
      .map((a) => ({ text: a.textContent?.trim() ?? "", href: abs(a.getAttribute("href") ?? "") }))
      .filter((l) => l.text);
  const meta = (n: string) =>
    document.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.getAttribute("content") ??
    null;

  return {
    meta: {
      title: document.title,
      description: meta("description"),
      ogImage: meta("og:image"),
      siteName: meta("og:site_name"),
      lang: document.documentElement.lang,
      pageHeight: document.documentElement.scrollHeight,
    },
    images,
    theme,
    sections,
    chrome: { header: linksOf("header, nav"), footer: linksOf("footer") },
  };
}, rootSelector);

// ---- Rasterize media with no image URL --------------------------------------
// Lottie/canvas/inline-SVG illustrations (hero art, product shots) have no file to import.
// Screenshot each one with a transparent background and add it to `images` as a `file:` src;
// import-assets uploads it like any other image. Animated art is captured as one still frame.
mkdirSync(join(outDir, "rasters"), { recursive: true });
const rasterHandles = await page.$$(
  "lottie-player, dotlottie-player, [data-component*=lottie], main canvas, main svg:has(image)"
);
let rasterIndex = 0;
for (const handle of rasterHandles) {
  await handle.scrollIntoViewIfNeeded().catch(() => {});
  const box = await handle.boundingBox();
  if (!box || box.width < 100 || box.height < 100) continue;
  const file = join(process.cwd(), outDir, "rasters", `raster-${rasterIndex++}.png`);
  await page.waitForTimeout(800); // let the first frame settle
  await handle.screenshot({ path: file, omitBackground: true }).catch(() => {});
  (data.images as unknown[]).push({
    src: `file:${file}`,
    alt: "",
    kind: "content",
    source: "raster",
    rect: {
      x: Math.round(box.x),
      y: Math.round(box.y),
      w: Math.round(box.width),
      h: Math.round(box.height),
    },
  });
}
await page.evaluate(() => window.scrollTo(0, 0));

// ---- Inline (data:) images ---------------------------------------------------
// Logo marquees and avatar carousels often ship base64 <img> sources, which the URL-based
// classifier above skips. Decode each unique one to rasters/ and add it as a `file:` image
// (source "data-uri") with the alt text that names the company/person. Marquees repeat their
// images, so dedupe by content hash. Open the saved files (image-sheet) before trusting names.
const inline = await page.evaluate(() =>
  [...document.querySelectorAll("img")]
    .filter((el) => el.currentSrc.startsWith("data:image/") && el.naturalWidth >= 32)
    .map((el) => {
      const r = el.getBoundingClientRect();
      return {
        data: el.currentSrc,
        alt: el.alt,
        x: Math.round(r.x),
        y: Math.round(r.y + scrollY),
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    })
);
const inlineSeen = new Set<string>();
let inlineIndex = 0;
for (const item of inline) {
  const hash = createHash("sha1").update(item.data).digest("hex");
  if (inlineSeen.has(hash)) continue;
  inlineSeen.add(hash);
  const [meta, payload] = item.data.split(",");
  const mime = meta.slice(5).split(";")[0];
  const ext = mime.includes("svg")
    ? "svg"
    : mime.includes("jpeg")
      ? "jpg"
      : mime.split("/")[1] || "png";
  const file = join(process.cwd(), outDir, "rasters", `data-${inlineIndex++}.${ext}`);
  writeFileSync(
    file,
    meta.includes("base64") ? Buffer.from(payload, "base64") : decodeURIComponent(payload)
  );
  (data.images as unknown[]).push({
    src: `file:${file}`,
    alt: item.alt,
    kind: "content",
    source: "data-uri",
    rect: { x: item.x, y: item.y, w: item.w, h: item.h },
  });
}

// ---- Inactive tab / accordion panel text ------------------------------------
// Visible-text extraction misses everything behind a tab or collapsed row. Click each
// control and record its panel text so those sections can be rebuilt verbatim.
const interactive = await page.evaluate(async () => {
  const out: {
    kind: "tab" | "disclosure";
    label: string;
    y: number;
    panelText: string;
    /** Images that are visible in the panel after the click (tab screenshots, row illustrations). */
    panelImages: { src: string; alt: string; w: number; h: number; nw: number; nh: number }[];
  }[] = [];
  const controls = [
    ...document.querySelectorAll<HTMLElement>("main [role=tab], main button[aria-expanded]"),
  ];
  for (const el of controls) {
    const kind = el.getAttribute("role") === "tab" ? "tab" : "disclosure";
    el.scrollIntoView({ block: "center" });
    el.click();
    await new Promise((r) => setTimeout(r, 250));
    const panelId = el.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    // Panels that aren't wired with aria-controls: use the nearest visible tabpanel in the section
    const scope =
      panel ?? el.closest("section, [class*=tabs], [data-component]")?.parentElement ?? document;
    const panelImages = [...scope.querySelectorAll<HTMLImageElement>("img")]
      .filter((i) => i.getBoundingClientRect().width > 24 && !i.closest("header, nav, footer"))
      .map((i) => ({
        src: new URL(i.currentSrc || i.src, location.href).href,
        alt: i.alt ?? "",
        w: Math.round(i.getBoundingClientRect().width),
        h: Math.round(i.getBoundingClientRect().height),
        nw: i.naturalWidth,
        nh: i.naturalHeight,
      }));
    out.push({
      panelImages,
      kind,
      label: el.innerText.trim().slice(0, 120),
      y: Math.round(el.getBoundingClientRect().y + scrollY),
      panelText: (panel?.innerText ?? "").trim().slice(0, 4000),
    });
  }
  window.scrollTo(0, 0);
  return out;
});
(data as Record<string, unknown>).interactive = interactive;
// Images that only appear after a click (lazy tab screenshots) never showed up in the first pass:
// add them so import-assets uploads them. Matches the shape of the images found above.
{
  const known = new Set((data.images as { src: string }[]).map((i) => i.src));
  for (const row of interactive) {
    for (const img of row.panelImages) {
      if (known.has(img.src) || img.src.startsWith("data:")) continue;
      known.add(img.src);
      (data.images as unknown[]).push({
        src: img.src,
        alt: img.alt,
        kind: "content",
        source: "img",
        rect: { x: 0, y: row.y, w: img.w, h: img.h },
        natural: { w: img.nw, h: img.nh },
        fromPanel: row.label,
      });
    }
  }
}

// Dark-mode detection: re-read body colors with prefers-color-scheme: dark.
const lightBg = data.theme.body?.["background-color"];
await page.emulateMedia({ colorScheme: "dark" });
const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const hasDarkMode = !!lightBg && darkBg !== lightBg;

await browser.close();

// ---- Full-resolution URLs -------------------------------------------------
// Pages serve resized/recompressed variants (?w=750&q=60&fm=avif, Next's /_next/image).
// Try the original: unwrap Next's `url` param, strip known resize params, and keep the
// shorter URL only if a HEAD request confirms it still serves an image.
const RESIZE_PARAMS = [
  "w",
  "h",
  "q",
  "fm",
  "fit",
  "f",
  "width",
  "height",
  "quality",
  "format",
  "auto",
  "dpr",
  "fl",
  "crop",
  "resize",
  "fp-x",
  "fp-y",
  "fp-z",
];
async function fullResolution(src: string): Promise<string> {
  const u = new URL(src);
  if (u.pathname === "/_next/image" && u.searchParams.get("url")) {
    return fullResolution(new URL(u.searchParams.get("url")!, u.origin).href);
  }
  const stripped = new URL(src);
  RESIZE_PARAMS.forEach((p) => stripped.searchParams.delete(p));
  if (stripped.href === src) return src;
  try {
    const head = await fetch(stripped.href, { method: "HEAD", signal: AbortSignal.timeout(8000) });
    if (head.ok && head.headers.get("content-type")?.startsWith("image/")) return stripped.href;
  } catch {}
  return src;
}
const normalized = new Map<string, (typeof data.images)[number]>();
for (const img of data.images) {
  const full =
    img.kind === "skipped" || img.src.startsWith("file:") ? img.src : await fullResolution(img.src);
  if (!normalized.has(full))
    normalized.set(full, {
      ...img,
      src: full,
      originalSrc: img.src,
    } as (typeof data.images)[number]);
}
data.images = [...normalized.values()];

const result = { url, extractedAt: new Date().toISOString(), hasDarkMode, ...data };
writeFileSync(join(outDir, "extract.json"), JSON.stringify(result, null, 2));

const byKind = (k: string) => data.images.filter((i) => i.kind === k).length;
console.log(`Wrote ${join(outDir, "extract.json")}`);
console.log(
  `Images: ${byKind("content")} content, ${byKind("logo")} logo, ${byKind("skipped")} skipped`
);
console.log(`Sections: ${data.sections.length} | dark mode: ${hasDarkMode}`);
