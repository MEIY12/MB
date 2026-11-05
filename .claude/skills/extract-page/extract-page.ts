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
 * Blocked by bot protection (Akamai/Cloudflare "Access Denied")? The script exits 3 and writes no
 * extract.json. Have the SE save the page with the SingleFile browser extension (backup: Chrome
 * "Save Page As → Webpage, Complete") to `.xerox/<host>/<slug>/source.html`, then re-run: that file is
 * picked up automatically. Or pass it explicitly:
 *   bun run .claude/skills/extract-page/extract-page.ts [<url>] --html <saved.html> [--url <original-url>]
 * `--url` defaults to the `url:` in SingleFile's header comment. Scripts are stripped from a saved
 * copy, so tabs/accordions are read statically (aria-controls panels) instead of clicked.
 *
 * --root: the element whose direct children are the page's sections. Default is `main`
 * (or `body`), descending through single-child wrappers. Pass it when the default picks
 * the wrong container (no <main>, a page-wide wrapper with many children, a layout shell).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const takeFlag = (name: string) => {
  const i = args.indexOf(name);
  return i > -1 ? args.splice(i, 2)[1] : undefined;
};
const rootSelector = takeFlag("--root");
const htmlFlag = takeFlag("--html");
const urlFlag = takeFlag("--url");
let url = urlFlag ?? (/^https?:\/\//.test(args[0] ?? "") ? args[0] : undefined);
// SingleFile writes "url: <original>" in a header comment; use it when --url is omitted.
if (!url && htmlFlag && existsSync(htmlFlag)) {
  url = readFileSync(htmlFlag, "utf8")
    .slice(0, 2000)
    .match(/url:\s*(https?:\/\/\S+)/)?.[1];
}
if (!url) {
  console.error(
    'Usage: bun run .claude/skills/extract-page/extract-page.ts <url> [outDir] [--root "<css selector>"] [--html <saved.html> [--url <original-url>]]\n' +
      "--html needs --url unless the file is a SingleFile save (its header comment names the URL)."
  );
  process.exit(1);
}

const { hostname, pathname } = new URL(url);
const slug = pathname.replace(/^\/|\/$/g, "").replace(/\//g, "-") || "home";
const outDir = args.find((a) => a !== url) ?? join(".xerox", hostname, slug);
mkdirSync(outDir, { recursive: true });

// A saved copy: explicit --html, else <outDir>/source.html if the SE dropped one there.
const dropPath = join(".xerox", hostname, slug, "source.html");
const htmlFile = htmlFlag ?? (existsSync(dropPath) ? dropPath : undefined);
if (htmlFile && !existsSync(htmlFile)) {
  console.error(`--html file not found: ${htmlFile}`);
  process.exit(1);
}
const staticMode = !!htmlFile;
if (staticMode) console.log(`Reading saved copy ${htmlFile} (source URL ${url})`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
// "networkidle" never fires on pages with chat widgets, analytics beacons or video, so don't let
// it be the gate: load first, then give the network a bounded chance to settle.
const response = await page.goto(htmlFile ? pathToFileURL(resolve(htmlFile)).href : url, {
  waitUntil: "load",
  timeout: 60_000,
});
await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});

// ---- Bot-block detection -----------------------------------------------------
// Akamai/Cloudflare serve headless Chromium a challenge or "Access Denied" page that would
// otherwise be extracted as a real (empty) page. Detect it, write nothing, and ask for a capture.
// Never work around it (no header spoofing or stealth patches): the SE saves the page themselves.
{
  const probe = await page.evaluate(() => ({
    title: document.title,
    text: document.body?.innerText ?? "",
    images: document.images.length,
  }));
  const phrases =
    /access denied|you don'?t have permission to access|reference #\d|pardon our interruption|checking your browser|just a moment|attention required|verify you are (a )?human|unusual traffic|request blocked|are you a robot|system maintenance|we.?re working on it|be right back|temporarily unavailable|under maintenance|scheduled maintenance|service unavailable/i;
  const short = probe.text.length < 1500;
  const status = staticMode ? 200 : (response?.status() ?? 200);
  const blocked =
    status >= 400 ||
    phrases.test(probe.title) ||
    (short && phrases.test(probe.text)) ||
    (probe.text.trim().length < 200 && probe.images < 3);
  if (blocked) {
    await browser.close();
    console.error(
      `BLOCKED: ${url} returned a bot-protection / empty page (status ${status}, title "${probe.title}").` +
        (staticMode
          ? " The saved file itself is a block page: capture it again from a real browser session."
          : "")
    );
    console.error(
      [
        "Nothing was written. The site did not serve this browser the real page (bot protection,",
        "a maintenance page or a challenge). Ask the SE to save the page from their own browser:",
        "",
        '  1. Install SingleFile (Chrome Web Store: search "SingleFile", by gildas; also Firefox/Edge).',
        "  2. In their normal browser, open the page URL and wait until it has fully loaded.",
        "  3. Scroll slowly to the bottom and back to the top, so lazy images and sections load.",
        "  4. Dismiss cookie/consent banners and pop-ups, then click the SingleFile toolbar icon.",
        "     It downloads one .html file (a few MB is normal) when the progress badge finishes.",
        `  5. Move or rename that file to  ${dropPath}`,
        '     (no SingleFile? Chrome: Cmd/Ctrl+S → Format: "Webpage, Complete", same destination.)',
        `  6. Re-run: bun run .claude/skills/extract-page/extract-page.ts ${url}`,
        "",
        "Open the saved file in a browser first: it should look like the real page, not an error.",
      ].join("\n")
    );
    process.exit(3);
  }
}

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

const evalArgs = { rootSel: rootSelector, base: staticMode ? url : page.url() };
const data = await page.evaluate((a) => {
  const { rootSel, base } = a;
  const abs = (u: string) => {
    try {
      return new URL(u, base).href;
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
  // Component-based sites (e.g. <hgf-c360nav>) render their header inside OPEN shadow roots, which
  // document.querySelectorAll and Element.closest never enter: the logo and nav simply vanish.
  const shadowRoots = (root: ParentNode = document): ShadowRoot[] => {
    const out: ShadowRoot[] = [];
    for (const el of root.querySelectorAll("*")) {
      if (el.shadowRoot) out.push(el.shadowRoot, ...shadowRoots(el.shadowRoot));
    }
    return out;
  };
  const roots: ParentNode[] = [document, ...shadowRoots()];
  const deepAll = (sel: string): Element[] => roots.flatMap((r) => [...r.querySelectorAll(sel)]);
  /** closest() that also climbs out of shadow roots through their host. */
  const within = (el: Element, sel: string): boolean => {
    for (let n: Element | null = el; n;) {
      if (n.closest(sel)) return true;
      const root = n.getRootNode();
      n = root instanceof ShadowRoot ? root.host : null;
    }
    return false;
  };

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
    // Also treat anything wholly inside the top 140px band as header chrome (headers built from
    // plain divs inside a shadow root have no <header>/<nav> ancestor).
    const inChrome = within(el, "header, nav, [role=banner]") || rect.y + rect.h <= 140;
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
  (deepAll("img") as HTMLImageElement[]).forEach((el) => {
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
    links: [...el.querySelectorAll("a")].slice(0, 40).map((a) => ({
      text: a.textContent?.trim() ?? "",
      href: abs(a.getAttribute("href") ?? ""),
    })),
    background: getComputedStyle(el).backgroundColor,
    // Colored surfaces inside the section (cards, panels, bands): sample these instead of
    // eyeballing screenshots. Transparent and tiny elements are skipped.
    surfaces: [...el.querySelectorAll("*")]
      .map((child) => {
        const cs = getComputedStyle(child);
        const r = rectOf(child);
        return {
          color: cs.backgroundColor,
          radius: cs.borderRadius,
          // Soft shadows and translucent borders are what make a card read as a card.
          shadow: cs.boxShadow === "none" ? "" : cs.boxShadow.slice(0, 120),
          border:
            parseFloat(cs.borderTopWidth) > 0 ? `${cs.borderTopWidth} ${cs.borderTopColor}` : "",
          ...r,
        };
      })
      .filter(
        (s) => s.color !== "rgba(0, 0, 0, 0)" && s.color !== "transparent" && s.w * s.h >= 20_000
      )
      .slice(0, 24),
    // ---- Behaviour (what a static screenshot cannot show) --------------------------------
    // Everything below is read from computed styles; nothing is scrolled or clicked here.
    ...(() => {
      const all = [...el.querySelectorAll("*")] as HTMLElement[];
      const shown = (e: Element) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };

      // 1. Sticky / fixed elements, and stacks of them (siblings pinned at stepped offsets).
      //    The empty-looking height after the last pinned element is the scroll runway.
      const sticky = all
        .filter((e) => ["sticky", "fixed"].includes(getComputedStyle(e).position) && shown(e))
        .slice(0, 40)
        .map((e) => {
          const cs = getComputedStyle(e);
          const p = e.parentElement!;
          return {
            position: cs.position,
            top: cs.top,
            ...rectOf(e),
            parent: rectOf(p),
            text: (e.innerText ?? "").trim().slice(0, 40),
          };
        });
      const stacks: Record<string, unknown>[] = [];
      const groupKey = (s: (typeof sticky)[number]) => `${s.parent.y}:${s.parent.h}`;
      const groups = new Map<string, typeof sticky>();
      for (const s of sticky)
        if (s.position === "sticky")
          groups.set(groupKey(s), [...(groups.get(groupKey(s)) ?? []), s]);
      for (const g of groups.values()) {
        if (g.length < 3) continue;
        const tops = g.map((s) => parseFloat(s.top));
        const widths = g.map((s) => s.w);
        const last = g[g.length - 1];
        stacks.push({
          count: g.length,
          firstTop: tops[0],
          topStep: Math.round(((tops[tops.length - 1] - tops[0]) / (g.length - 1)) * 10) / 10,
          firstWidth: widths[0],
          widthStep:
            Math.round(((widths[widths.length - 1] - widths[0]) / (g.length - 1)) * 10) / 10,
          heights: g.map((s) => s.h),
          pitch: g.length > 1 ? g[1].y - g[0].y : 0,
          // Height left in the pinning parent after the last card ends = how long it stays pinned.
          runway: Math.max(0, last.parent.y + last.parent.h - (last.y + last.h)),
          parent: g[0].parent,
        });
      }

      // 2. Large gradient backgrounds. Identical repeats (carousel overlays) collapse into one row.
      const gradMap = new Map<string, Record<string, unknown>>();
      for (const e of all) {
        const cs = getComputedStyle(e);
        if (!cs.backgroundImage.includes("gradient")) continue;
        const r = rectOf(e);
        if (r.w < 700 || r.h < 250) continue;
        const key = `${cs.backgroundImage}|${r.w}|${r.h}`;
        const hit = gradMap.get(key);
        if (hit) (hit.count as number)++;
        else
          gradMap.set(key, {
            gradient: cs.backgroundImage.slice(0, 400),
            radius: cs.borderRadius,
            count: 1,
            ...r,
          });
      }
      const gradients = [...gradMap.values()].slice(0, 16);

      // 3. Scroll-reveal state: text and images that exist and have layout but are not painted
      //    (opacity 0 on the element or an ancestor). A saved copy never runs the reveal script.
      const painted = (e: Element) =>
        (e as HTMLElement).checkVisibility
          ? (e as HTMLElement).checkVisibility({ opacityProperty: true, visibilityProperty: true })
          : true;
      const hiddenHeadings = [...el.querySelectorAll("h1,h2,h3,h4,p,a,button")]
        .filter((e) => shown(e) && !painted(e))
        .slice(0, 30)
        .map((e) => (e.textContent ?? "").trim().slice(0, 50))
        .filter(Boolean);
      const hiddenImages = [...el.querySelectorAll("img,svg,video")].filter(
        (e) => shown(e) && !painted(e)
      ).length;

      // 4. Carousels / sliders: a row of >= 3 same-height siblings laid out on one line whose
      //    union spills outside the nearest clipping ancestor (overflow hidden/auto/scroll).
      //    `visible` counts the items at least half inside that clip box.
      const clipOf = (e: HTMLElement) => {
        for (let p = e.parentElement; p; p = p.parentElement)
          if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return p;
        return null;
      };
      const carousels: Record<string, unknown>[] = [];
      const seenRows = new Set<string>();
      for (const e of all) {
        const kids = [...e.children].filter(shown) as HTMLElement[];
        if (kids.length < 3) continue;
        const rects = kids.map((k) => k.getBoundingClientRect());
        const rowTop = rects[0].top;
        if (!rects.every((r) => Math.abs(r.top - rowTop) < 6 && r.left >= rects[0].left - 1))
          continue;
        const clip = clipOf(e) ?? (e.scrollWidth > e.clientWidth + 20 ? e : null);
        if (!clip) continue;
        const box = clip.getBoundingClientRect();
        // Ignore small widgets (dots, animated product demos): a slider is wide, tall enough to hold content, with real items.
        if (box.width < 400 || box.height < 60 || rects[0].width < 60) continue;
        const spill =
          Math.max(...rects.map((r) => r.right)) > box.right + 10 ||
          Math.min(...rects.map((r) => r.left)) < box.left - 10;
        if (!spill && !/carousel|swiper|embla|slick|slider/i.test(e.className?.toString() ?? ""))
          continue;
        // A wrapper around whole copies of a track (one child wider than the clip) is not a row of slides.
        if (rects[0].width > box.width * 2) continue;
        const key = `${Math.round(rowTop + scrollY)}:${Math.round(rects[0].width)}`;
        if (seenRows.has(key)) continue;
        seenRows.add(key);
        const inView = rects.filter(
          (r) => Math.min(r.right, box.right) - Math.max(r.left, box.left) >= r.width * 0.5
        );
        const firstInView = rects.findIndex(
          (r) => Math.min(r.right, box.right) - Math.max(r.left, box.left) >= r.width * 0.5
        );
        carousels.push({
          x: Math.round(box.left),
          y: Math.round(box.top + scrollY),
          w: Math.round(box.width),
          h: Math.round(box.height),
          total: kids.length,
          visible: inView.length,
          firstVisibleIndex: firstInView,
          item: { w: Math.round(rects[0].width), h: Math.round(rects[0].height) },
          gap: Math.round(rects[1].left - rects[0].right),
          // Infinite-loop carousels repeat their slides: compare `total` with `uniqueTexts`.
          uniqueTexts: new Set(kids.map((k) => (k.innerText ?? "").trim().slice(0, 40))).size,
          note:
            inView.length === 0
              ? "no item inside the clip box (transform-driven or looped slider): total/item size are still right, visible count is not"
              : "",
        });
        if (carousels.length >= 12) break;
      }
      // A slider nested inside another listed slider is a detail of it, not a second slider.
      const topLevelCarousels = carousels.filter(
        (c, i) =>
          !carousels.some(
            (o, j) =>
              j !== i &&
              (o.x as number) <= (c.x as number) &&
              (o.y as number) <= (c.y as number) &&
              (o.x as number) + (o.w as number) >= (c.x as number) + (c.w as number) &&
              (o.y as number) + (o.h as number) >= (c.y as number) + (c.h as number) &&
              (o.w as number) * (o.h as number) > (c.w as number) * (c.h as number)
          )
      );

      // 5. Type scale actually used: every heading and the first paragraph, measured.
      const type = [...el.querySelectorAll("h1,h2,h3,h4,p")]
        .filter((e) => shown(e) && (e.textContent ?? "").trim())
        .slice(0, 14)
        .map((e) => {
          const cs = getComputedStyle(e);
          return {
            tag: e.tagName.toLowerCase(),
            text: (e.textContent ?? "").trim().slice(0, 40),
            fontSize: cs.fontSize,
            fontWeight: cs.fontWeight,
            lineHeight: cs.lineHeight,
            color: cs.color,
            textAlign: cs.textAlign,
            maxWidth: cs.maxWidth,
            ...rectOf(e),
          };
        });

      // 6. Selected state at capture time: active tabs / current items.
      const selected = [
        ...el.querySelectorAll(
          '[aria-selected="true"], [aria-current]:not([aria-current="false"]), [aria-pressed="true"]'
        ),
      ]
        .filter(shown)
        .slice(0, 12)
        .map((e) => (e.textContent ?? "").trim().slice(0, 40));

      const behaviour: string[] = [];
      for (const s of stacks)
        behaviour.push(
          `sticky stack x${s.count} (top step ${s.topStep}px, width step ${s.widthStep}px, runway ${s.runway}px)`
        );
      if (!stacks.length && sticky.length)
        behaviour.push(`${sticky.length} sticky/fixed element(s)`);
      for (const c of topLevelCarousels)
        behaviour.push(`carousel ${c.visible} of ${c.total} visible (${c.uniqueTexts} unique)`);
      if (hiddenHeadings.length || hiddenImages)
        behaviour.push(
          `scroll-reveal: ${hiddenHeadings.length} text + ${hiddenImages} media not painted`
        );
      if (gradients.length) behaviour.push(`${gradients.length} large gradient(s)`);
      return {
        sticky,
        stickyStacks: stacks,
        gradients,
        hiddenText: hiddenHeadings,
        hiddenMedia: hiddenImages,
        carousels: topLevelCarousels,
        type,
        selected,
        behaviour,
      };
    })(),
  }));

  // ---- Chrome + meta ---------------------------------------------------
  const linksOf = (sel: string) =>
    deepAll(
      `${sel
        .split(",")
        .map((x) => `${x.trim()} a`)
        .join(", ")}`
    )
      .filter((a) => sel.includes("footer") || !within(a, "footer"))
      .map((a) => ({
        text: a.textContent?.trim() ?? "",
        href: abs(a.getAttribute("href") ?? ""),
      }))
      .filter((l) => l.text);
  /** <header>/<nav> links plus any visible link in the top 140px band (div-built or shadow-DOM headers). */
  const headerLinks = () => {
    const band = (deepAll("a") as HTMLAnchorElement[])
      .filter((a) => {
        const r = a.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.y + scrollY < 140;
      })
      .map((a) => ({ text: a.textContent?.trim() ?? "", href: abs(a.getAttribute("href") ?? "") }))
      .filter((l) => l.text);
    // Top-band buttons (dropdown triggers such as "Products") carry the nav labels but have no href.
    const triggers = (deepAll("button, [role=button], hgf-button") as HTMLElement[])
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.y + scrollY < 140;
      })
      .map((b) => ({ text: (b.textContent ?? "").trim(), href: "" }))
      .filter((l) => l.text && l.text.length < 40);
    const seen = new Set<string>();
    return [...linksOf("header, nav"), ...band, ...triggers].filter((l) => {
      const k = `${l.text}|${l.href}`;
      return seen.has(k) ? false : (seen.add(k), true);
    });
  };
  const meta = (n: string) =>
    document.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.getAttribute("content") ??
    null;

  // ---- Page surfaces ---------------------------------------------------
  // Wide, tall elements with a gradient or a non-white fill, INCLUDING ancestors of several
  // sections (the per-section `gradients[]` only sees descendants). A dark band that runs behind
  // a hero, a tile row, a carousel and a stack is one element here. Pseudo-elements are checked
  // too (a fill is often on ::before). Identical repeats collapse into `count`.
  const surfaceMap = new Map<string, Record<string, unknown>>();
  for (const e of document.querySelectorAll("body *")) {
    const r = e.getBoundingClientRect();
    if (r.width < window.innerWidth * 0.9 || r.height < 400) continue;
    for (const pseudo of [null, "::before", "::after"] as const) {
      const cs = getComputedStyle(e, pseudo);
      if (pseudo && (cs.content === "none" || cs.display === "none")) continue;
      const bg = cs.backgroundColor;
      const filled = bg !== "rgba(0, 0, 0, 0)" && bg !== "rgb(255, 255, 255)";
      const gradient = cs.backgroundImage.includes("gradient");
      if (!filled && !gradient) continue;
      const rect = {
        x: Math.round(r.left),
        y: Math.round(r.top + window.scrollY),
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
      const key = `${pseudo}|${bg}|${cs.backgroundImage}|${rect.y}|${rect.h}`;
      const hit = surfaceMap.get(key);
      if (hit) (hit.count as number)++;
      else
        surfaceMap.set(key, {
          selector: `${e.tagName.toLowerCase()}${pseudo ?? ""}${typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/)[0] : ""}`,
          backgroundColor: filled ? bg : null,
          backgroundImage: gradient ? cs.backgroundImage.slice(0, 400) : null,
          position: cs.position,
          count: 1,
          ...rect,
        });
    }
  }
  const pageSurfaces = [...surfaceMap.values()].slice(0, 24);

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
    pageSurfaces,
    chrome: {
      header: headerLinks(),
      footer: linksOf("footer"),
    },
    // Every link (hidden ones included) in the shadow roots that host the top-band chrome: the
    // mega-menu / dropdown panels exist in the DOM even though they are not painted.
    navPanels: (() => {
      const hostRoots = new Set<ParentNode>();
      for (const el of deepAll("a, button, hgf-button")) {
        const r = el.getBoundingClientRect();
        const root = el.getRootNode();
        if (r.width > 0 && r.y + scrollY < 140 && root instanceof ShadowRoot) hostRoots.add(root);
      }
      const seen = new Set<string>();
      return [...hostRoots]
        .flatMap((r) => [...r.querySelectorAll("a")])
        .map((a) => ({
          text: a.textContent?.trim() ?? "",
          href: abs(a.getAttribute("href") ?? ""),
        }))
        .filter(
          (l) => l.text && !seen.has(`${l.text}|${l.href}`) && !!seen.add(`${l.text}|${l.href}`)
        );
    })(),
    coverage: {
      shadowRoots: roots.length - 1,
      headerNavTags: document.querySelectorAll("header, nav").length,
    },
  };
}, evalArgs);

// Which sections does each page surface cover? A surface that covers 2+ sections is a shared
// backdrop: build those sections transparent inside ONE wrapper with this fill (see lessons.md).
{
  type Box = { y: number; h: number };
  const secs = (data.sections as { rect?: Box }[]).map((s) => s.rect);
  for (const surf of data.pageSurfaces as (Box & { spansSections?: number[] })[]) {
    surf.spansSections = secs.flatMap((r, i) =>
      r && r.y < surf.y + surf.h && r.y + r.h > surf.y ? [i] : []
    );
  }
}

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
  const file = resolve(outDir, "rasters", `raster-${rasterIndex++}.png`);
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
const inline = await page.evaluate(() => {
  const box = (el: Element, data: string, alt: string) => {
    const r = el.getBoundingClientRect();
    return {
      data,
      alt,
      x: Math.round(r.x),
      y: Math.round(r.y + scrollY),
      w: Math.round(r.width),
      h: Math.round(r.height),
    };
  };
  const rootsOf = (root: ParentNode): ParentNode[] => [
    root,
    ...[...root.querySelectorAll("*")].flatMap((el) =>
      el.shadowRoot ? rootsOf(el.shadowRoot) : []
    ),
  ];
  // SVGs with only a viewBox report naturalWidth 0, so fall back to the rendered width.
  const out = rootsOf(document)
    .flatMap((r) => [...r.querySelectorAll("img")])
    .filter(
      (el) =>
        el.currentSrc.startsWith("data:image/") &&
        (el.naturalWidth >= 32 || el.getBoundingClientRect().width >= 32)
    )
    .map((el) => box(el, el.currentSrc, el.alt));
  // CSS backgrounds as data: URIs (SingleFile inlines every background image).
  for (const el of document.querySelectorAll("body *")) {
    const m = getComputedStyle(el).backgroundImage.match(/url\(["']?(data:image\/[^"']+)["']?\)/);
    const b = m && box(el, m[1], el.getAttribute("aria-label") ?? "");
    if (b && b.w >= 32 && b.h >= 32) out.push(b);
  }
  return out;
});
const inlineSeen = new Set<string>();
let inlineIndex = 0;
for (const item of inline) {
  const hash = createHash("sha1").update(item.data).digest("hex");
  if (inlineSeen.has(hash)) continue;
  inlineSeen.add(hash);
  const comma = item.data.indexOf(",");
  const meta = item.data.slice(0, comma);
  const payload = item.data.slice(comma + 1);
  const mime = meta.slice(5).split(";")[0];
  const ext = mime.includes("svg")
    ? "svg"
    : mime.includes("jpeg")
      ? "jpg"
      : mime.split("/")[1] || "png";
  const file = resolve(outDir, "rasters", `data-${inlineIndex++}.${ext}`);
  writeFileSync(
    file,
    meta.includes("base64") ? Buffer.from(payload, "base64") : decodeURIComponent(payload)
  );
  (data.images as unknown[]).push({
    src: `file:${file}`,
    alt: item.alt,
    kind: item.y + item.h <= 140 ? "logo" : "content",
    source: "data-uri",
    rect: { x: item.x, y: item.y, w: item.w, h: item.h },
  });
}

// ---- Inactive tab / accordion panel text ------------------------------------
// Visible-text extraction misses everything behind a tab or collapsed row. Click each
// control and record its panel text so those sections can be rebuilt verbatim.
const panelArgs = { base: staticMode ? url : page.url(), staticMode };
const interactive = await page.evaluate(async (a) => {
  const { base, staticMode } = a;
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
      // Saved copies have no scripts, so a click can't reveal a panel: its images stay hidden (0 width).
      .filter(
        (i) =>
          (i.getBoundingClientRect().width > 24 || (staticMode && panel && i.naturalWidth > 24)) &&
          !i.closest("header, nav, footer")
      )
      .map((i) => ({
        src: new URL(i.currentSrc || i.src, base).href,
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
}, panelArgs);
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
if (data.sections.length <= 4 && data.images.length <= 3) {
  console.warn(
    "WARNING: very thin page (<=4 sections, <=3 images). Compare with what the SE expects: this may be a splash, consent wall or maintenance page. If so, get a SingleFile copy (see the steps printed on a bot block) before planning anything."
  );
}

// ---- Coverage warnings: a zero here is almost always a miss, not a fact about the page --------
const cov = (data as { coverage?: { shadowRoots: number; headerNavTags: number } }).coverage;
console.log(`Shadow roots searched: ${cov?.shadowRoots ?? 0}`);
const warn = (m: string) => console.warn(`WARNING: ${m}`);
if (byKind("logo") === 0)
  warn(
    "no logo image found. Before drawing or substituting one, grep source for the brand name / alt text / `logo` class: it is usually in a shadow root, an iframe, a CSS background or an inline SVG."
  );
if ((data.chrome.header?.length ?? 0) < 3)
  warn(
    `only ${data.chrome.header?.length ?? 0} header links captured. The nav is probably in a closed shadow root or iframe; do not label nav hrefs "guesses" until you have grepped the raw source.`
  );
if (cov && cov.headerNavTags === 0 && cov.shadowRoots === 0)
  warn("no <header>/<nav> and no shadow roots: the chrome may live in an iframe.");
