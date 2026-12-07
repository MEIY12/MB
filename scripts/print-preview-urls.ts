/**
 * Print Contentful Content preview URLs for Banco Macro home (copy into Settings → Content preview).
 *
 * Usage:
 *   bun run scripts/print-preview-urls.ts
 *   bun run scripts/print-preview-urls.ts --base https://your-deployed-app.com
 */
import { MACRO_HOME_SLUG } from "../lib/macro-home/content";

const baseEq = process.argv.find((arg) => arg.startsWith("--base="))?.slice("--base=".length);
const baseFlagIndex = process.argv.indexOf("--base");
const baseFromFlag = baseFlagIndex >= 0 ? process.argv[baseFlagIndex + 1] : undefined;
const base = baseEq ?? baseFromFlag ?? "http://localhost:3000";

const secret = process.env.CONTENTFUL_PREVIEW_SECRET;

if (!secret) {
  console.error("Set CONTENTFUL_PREVIEW_SECRET in .env first.");
  process.exit(1);
}

const routedUniquePage = `${base}/api/enable-draft?ctype=uniquePage&slug={entry.fields.slug}&locale={locale}&secret=${secret}&timeline={timeline}`;

const macroHome = `${base}/api/enable-draft?ctype=uniquePage&slug=${MACRO_HOME_SLUG}&locale={locale}&secret=${secret}&timeline={timeline}`;

const embedded = `${base}/api/enable-draft?ctype={entry.sys.contentType.sys.id}&id={entry.sys.id}&locale={locale}&secret=${secret}&timeline={timeline}`;

console.log("\n=== Contentful → Settings → Content preview ===\n");
console.log("uniquePage (all pages, slug-driven):");
console.log(routedUniquePage);
console.log("\nBanco Macro home (fixed slug home-page):");
console.log(macroHome);
console.log("\nEmbedded types (banner, callToAction, collection, …):");
console.log(embedded);
console.log("\nLocal smoke test (macro home):");
console.log(
  `${base}/api/enable-draft?ctype=uniquePage&slug=${MACRO_HOME_SLUG}&locale=en-US&secret=${secret}\n`
);
