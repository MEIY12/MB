/**
 * Apply Theme Script
 *
 * Reads `extract.json` (from extract-page) and rewrites this project's theme:
 *   - app/globals.css          light-theme tokens in `:root` (background, foreground,
 *                              card, popover, primary + hover/foreground, radius)
 *   - app/layout.tsx           body (and optional heading) Google Font via next/font
 *   - app/styles/theme-bridge.css  --font-sans / --font-heading mapping
 *
 * Fonts: the source's computed font families are looked up in Google Fonts' public
 * metadata. An exact family match is used automatically. If there is none, the script
 * writes NOTHING, prints same-category suggestions and exits 2 — choose one and re-run
 * with --body "<Font>" / --heading "<Font>". Only the light theme is touched.
 *
 * Idempotent: font regions are regenerated from the current layout structure and the
 * heading rule lives between marker comments, so re-running replaces rather than stacks.
 *
 * Usage:
 *   bun run .claude/skills/apply-theme/apply-theme.ts <extract.json | folder>
 *     [--body "Font"] [--heading "Font"] [--primary "#hex"] [--dry-run]
 */
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    body: { type: "string" },
    heading: { type: "string" },
    primary: { type: "string" },
    "dry-run": { type: "boolean", default: false },
  },
});

const input = positionals[0];
if (!input) {
  console.error(
    'Usage: bun run .claude/skills/apply-theme/apply-theme.ts <extract.json | folder> [--body "Font"] [--heading "Font"] [--primary "#hex"] [--dry-run]'
  );
  process.exit(1);
}
const extractPath = statSync(input).isDirectory() ? join(input, "extract.json") : input;
const { theme } = JSON.parse(readFileSync(extractPath, "utf8")) as {
  theme: {
    body: Record<string, string> | null;
    h1: Record<string, string> | null;
    link: Record<string, string> | null;
    button: Record<string, string> | null;
    ctas?: { bg: string; color: string; radius: string; area: number; count: number }[];
    topBackgrounds: { value: string }[];
  };
};

const decisions: string[] = [];

// =============================================================================
// Colors
// =============================================================================

type RGB = [number, number, number];

/** Parses `rgb()/rgba()` computed colors; fully transparent returns null. */
function parseColor(css?: string): RGB | null {
  const m = css?.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/);
  if (!m || (m[4] !== undefined && Number(m[4]) === 0)) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}
const toHex = ([r, g, b]: RGB) =>
  `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const fromHex = (hex: string): RGB =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;

function toHsl([r, g, b]: RGB): [number, number, number] {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B),
    min = Math.min(R, G, B),
    l = (max + min) / 2,
    d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function fromHsl(h: number, s: number, l: number): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s,
    x = c * (1 - Math.abs(((h / 60) % 2) - 1)),
    m = l - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
const luminance = ([r, g, b]: RGB) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const readableOn = (bg: RGB): RGB => (luminance(bg) > 0.55 ? [17, 17, 17] : [255, 255, 255]);
/** A "brand-like" color: clearly saturated and neither near-black nor near-white. */
const isBrand = (c: RGB) => {
  const [, s, l] = toHsl(c);
  return s > 0.25 && l > 0.15 && l < 0.85;
};

const background = parseColor(theme.body?.["background-color"]) ?? [255, 255, 255];
const foreground = parseColor(theme.body?.color) ?? [17, 17, 17];

// Primary: filled CTAs ranked by on-screen area (extract-page `ctas`), then link color, then
// top backgrounds. The first brand-like (saturated, not near-black/white) color wins.
const ctas = (theme.ctas ?? [])
  .map((c) => ({ ...c, rgb: parseColor(c.bg) }))
  .filter((c): c is typeof c & { rgb: RGB } => !!c.rgb);
// Prefer a brand-like CTA; sites with neutral (black/white) CTAs fall back to the largest CTA
// that isn't just the page background.
const brandCta = ctas.find((c) => isBrand(c.rgb));
const topCta = brandCta ?? ctas.find((c) => toHex(c.rgb) !== toHex(background));
const brandCandidates = [
  parseColor(theme.link?.color),
  ...theme.topBackgrounds.map((b) => parseColor(b.value)),
];
const primary: RGB | null = flags.primary
  ? fromHex(flags.primary)
  : (topCta?.rgb ?? brandCandidates.find((c): c is RGB => !!c && isBrand(c)) ?? null);
const tokens: Record<string, string> = {
  "--background": toHex(background),
  "--foreground": toHex(foreground),
  "--card": toHex(background),
  "--card-foreground": toHex(foreground),
  "--popover": toHex(background),
  "--popover-foreground": toHex(foreground),
};
if (primary) {
  const [h, s, l] = toHsl(primary);
  tokens["--primary"] = toHex(primary);
  tokens["--primary-hover"] = toHex(fromHsl(h, s, Math.max(0, l - 0.08)));
  const ctaText = topCta && toHex(topCta.rgb) === toHex(primary) ? parseColor(topCta.color) : null;
  // Only trust the CTA's text color if it actually contrasts with the primary background.
  tokens["--primary-foreground"] = toHex(
    ctaText && Math.abs(luminance(ctaText) - luminance(primary)) > 0.4
      ? ctaText
      : readableOn(primary)
  );
  const why = flags.primary
    ? "from --primary"
    : topCta
      ? `largest filled CTA color (${topCta.count} CTAs, ${topCta.area}px\u00b2)`
      : "no filled CTAs; first brand-like link/background color";
  decisions.push(`primary ${toHex(primary)} (${why})`);
  if (!flags.primary && !brandCta)
    decisions.push(
      "LOW CONFIDENCE primary — verify against the screenshot and pass --primary if wrong"
    );
} else {
  decisions.push(
    'no brand-like primary found — kept kernel --primary; pass --primary "#hex" to set it'
  );
}
const radiusPx = parseFloat(ctas[0]?.radius ?? theme.button?.["border-radius"] ?? "");
if (Number.isFinite(radiusPx) && radiusPx > 0 && radiusPx <= 24) {
  tokens["--radius"] = `${+(radiusPx / 16).toFixed(3)}rem`;
  decisions.push(`--radius ${tokens["--radius"]} from CTA border-radius ${radiusPx}px`);
} else if (Number.isFinite(radiusPx) && radiusPx > 24) {
  // A pill button (large radius) would round every card; --radius is the card radius.
  decisions.push(
    `--radius kept at kernel default: CTA radius ${radiusPx}px looks like a pill; set --radius from a card's radius (sections[].surfaces) and make button.tsx pill-shaped`
  );
}

// =============================================================================
// Fonts (Google Fonts public metadata)
// =============================================================================

type Meta = {
  family: string;
  category: string;
  popularity: number;
  axes?: { tag: string }[];
  fonts: Record<string, unknown>;
};
const raw = await (await fetch("https://fonts.google.com/metadata/fonts")).text();
const catalog = (JSON.parse(raw.replace(/^\)\]\}'/, "")) as { familyMetadataList: Meta[] })
  .familyMetadataList;
const byName = new Map(catalog.map((f) => [f.family.toLowerCase(), f]));

const GENERIC =
  /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-.*|-apple-system|blinkmacsystemfont|arial|helvetica|times.*)$/i;
const familiesOf = (css?: string) =>
  (css ?? "").split(",").map((f) => f.trim().replace(/^["']|["']$/g, ""));
const CATEGORY_BY_GENERIC: Record<string, string> = {
  serif: "Serif",
  "sans-serif": "Sans Serif",
  monospace: "Monospace",
  cursive: "Handwriting",
};

function resolveFont(role: string, override: string | undefined, css: string | undefined) {
  const list = familiesOf(css);
  const wanted = override ?? list.find((f) => byName.has(f.toLowerCase()));
  const hit = wanted ? byName.get(wanted.toLowerCase()) : undefined;
  if (hit) return hit;
  const source = list.find((f) => f && !GENERIC.test(f)) ?? list[0] ?? "unknown";
  const category =
    list.map((f) => CATEGORY_BY_GENERIC[f.toLowerCase()]).find(Boolean) ?? "Sans Serif";
  const suggestions = catalog
    .filter((f) => f.category === category)
    .sort((a, b) => a.popularity - b.popularity)
    .slice(0, 10)
    .map((f) => f.family);
  console.error(
    `NO_MATCH ${role}: "${override ?? source}" is not on Google Fonts (CSS stack: ${css}).`
  );
  console.error(
    `Nothing was written. Pick a close ${category} font and re-run with --${role} "<Font>". Popular ${category}: ${suggestions.join(", ")}`
  );
  process.exit(2);
}
const bodyFont = resolveFont("body", flags.body, theme.body?.["font-family"]);
const h1Family = theme.h1?.["font-family"];
// Same CSS stack as the body means same font: reuse the (possibly overridden) body font.
const headingFont =
  !flags.heading && (!h1Family || h1Family === theme.body?.["font-family"])
    ? bodyFont
    : resolveFont("heading", flags.heading, h1Family);
const separateHeading = headingFont.family !== bodyFont.family;
decisions.push(
  `body font ${bodyFont.family}${flags.body ? " (--body)" : " (exact Google Fonts match)"}`
);
decisions.push(
  separateHeading
    ? `heading font ${headingFont.family}${flags.heading ? " (--heading)" : " (exact match)"}`
    : "heading font = body font"
);

const ident = (f: Meta) => f.family.replace(/ /g, "_");
function fontConst(name: string, variable: string, f: Meta) {
  const isVariable = f.axes?.some((a) => a.tag === "wght");
  const weights = Object.keys(f.fonts).filter((k) => /^\d+$/.test(k));
  const weightLine =
    isVariable || weights.length === 0
      ? ""
      : `\n  weight: [${weights.map((w) => `"${w}"`).join(", ")}],`;
  return `const ${name} = ${ident(f)}({\n  variable: "${variable}",\n  subsets: ["latin"],${weightLine}\n});`;
}

// =============================================================================
// File edits
// =============================================================================

const edits: { path: string; before: string; after: string }[] = [];
const read = (p: string) => readFileSync(p, "utf8");

// --- app/globals.css ---------------------------------------------------------
{
  const path = "app/globals.css";
  let css = read(path);
  const start = css.indexOf(":root {");
  const end = css.indexOf("\n}", start);
  if (start < 0 || end < 0) throw new Error("Could not locate :root block in app/globals.css");
  let block = css.slice(start, end);
  for (const [name, value] of Object.entries(tokens)) {
    const re = new RegExp(`(\\n\\s*${name}:\\s*)[^;]+;(?:[ \\t]*/\\*[^*]*\\*/)?`);
    if (!re.test(block)) throw new Error(`Token ${name} not found in :root of ${path}`);
    block = block.replace(re, `$1${value};`);
  }
  css = css.slice(0, start) + block + css.slice(end);

  // Heading font rule between markers (removed when heading = body).
  const marker =
    /\n?\/\* xerox-page:heading-font:start \*\/[\s\S]*?\/\* xerox-page:heading-font:end \*\/\n?/;
  css = css.replace(marker, "");
  if (separateHeading) {
    css =
      css.trimEnd() +
      `\n\n/* xerox-page:heading-font:start */\n@layer base {\n  h1,\n  h2,\n  h3,\n  h4,\n  h5,\n  h6 {\n    font-family: var(--font-heading-src);\n  }\n}\n/* xerox-page:heading-font:end */\n`;
  }
  edits.push({ path, before: read(path), after: css });
}

// --- app/layout.tsx ----------------------------------------------------------
{
  const path = "app/layout.tsx";
  let tsx = read(path);
  const imports = [
    ident(bodyFont),
    ...(separateHeading ? [ident(headingFont)] : []),
    "Geist_Mono",
  ].filter((v, i, a) => a.indexOf(v) === i);
  tsx = tsx.replace(
    /import \{[^}]*\} from "next\/font\/google";/,
    `import { ${imports.join(", ")} } from "next/font/google";`
  );

  const consts = [
    fontConst("bodyFont", "--font-body-src", bodyFont),
    ...(separateHeading ? [fontConst("headingFont", "--font-heading-src", headingFont)] : []),
    `const geistMono = Geist_Mono({\n  variable: "--font-geist-mono",\n  subsets: ["latin"],\n});`,
  ].join("\n\n");
  const fontRegion = /(\/\/ Font Configuration\n\/\/ =+\n\n)[\s\S]*?(\n\n\/\/ =+\n\/\/ Metadata)/;
  if (!fontRegion.test(tsx))
    throw new Error("Could not locate the Font Configuration section in app/layout.tsx");
  tsx = tsx.replace(fontRegion, `$1${consts}$2`);

  const vars = [
    "${bodyFont.variable}",
    ...(separateHeading ? ["${headingFont.variable}"] : []),
    "${geistMono.variable}",
  ].join(" ");
  const cls = /className=\{`[^`]*?(flex min-h-screen[^`]*)`\}/;
  if (!cls.test(tsx)) throw new Error("Could not locate the <body> className in app/layout.tsx");
  tsx = tsx.replace(cls, `className={\`${vars} $1\`}`);
  edits.push({ path, before: read(path), after: tsx });
}

// --- app/styles/theme-bridge.css ---------------------------------------------
{
  const path = "app/styles/theme-bridge.css";
  let css = read(path);
  const sans = /--font-sans:[^;]+;/;
  if (!sans.test(css)) throw new Error("Could not locate --font-sans in theme-bridge.css");
  css = css.replace(/\n\s*--font-heading:[^;]+;/, "");
  css = css.replace(
    sans,
    `--font-sans: var(--font-body-src);${separateHeading ? "\n  --font-heading: var(--font-heading-src);" : ""}`
  );
  edits.push({ path, before: read(path), after: css });
}

// =============================================================================
// Write + report
// =============================================================================

for (const e of edits) {
  if (e.before !== e.after && !flags["dry-run"]) writeFileSync(e.path, e.after);
  console.log(
    `${flags["dry-run"] ? "would change" : e.before === e.after ? "unchanged   " : "updated     "} ${e.path}`
  );
}
console.log("\nTokens:", tokens);
decisions.forEach((d) => console.log(`- ${d}`));
if (!flags["dry-run"])
  writeFileSync(
    join(dirname(extractPath), "theme-applied.json"),
    JSON.stringify(
      { tokens, decisions, bodyFont: bodyFont.family, headingFont: headingFont.family },
      null,
      2
    )
  );
