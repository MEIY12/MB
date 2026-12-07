/**
 * Builds `.xerox/www.macro.com.ar/home-page/extract.json` from macro-home-content.json
 * and imports remote images as Contentful assets + mediaWrapper entries.
 *
 * Run: bun run scripts/ensure-macro-home-assets.ts
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const xeroxDir = join(root, ".xerox/www.macro.com.ar/home-page");
const content = JSON.parse(
  readFileSync(join(root, "lib/macro-home/macro-home-content.json"), "utf8")
) as Record<string, unknown>;

const IMAGE_KEYS = new Set(["desktop", "mobile", "image", "bg", "icon"]);
const seen = new Set<string>();

function walk(node: unknown): void {
  if (typeof node === "string") {
    if (/^https?:\/\//i.test(node) && /\.(png|jpe?g|webp|gif|svg|avif)(\?|$)/i.test(node)) {
      seen.add(node);
    }
    return;
  }
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) walk(item);
    return;
  }
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (typeof value === "string" && IMAGE_KEYS.has(key) && /^https?:\/\//i.test(value)) {
      seen.add(value);
    } else {
      walk(value);
    }
  }
}

walk(content);

mkdirSync(xeroxDir, { recursive: true });
const extract = {
  url: "https://www.macro.com.ar/",
  images: [...seen].sort().map((src) => ({
    src,
    alt: decodeURIComponent(src.split("/").pop()?.split("?")[0] ?? "Macro image"),
    kind: "content" as const,
  })),
};
writeFileSync(join(xeroxDir, "extract.json"), JSON.stringify(extract, null, 2));
console.log(`\n✓ Wrote ${extract.images.length} image URLs to ${xeroxDir}/extract.json\n`);

const proc = Bun.spawnSync(
  ["bun", "run", ".claude/skills/import-assets/import-assets.ts", xeroxDir],
  { cwd: root, stdout: "inherit", stderr: "inherit" }
);
process.exit(proc.exitCode ?? 1);
