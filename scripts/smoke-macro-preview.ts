/**
 * Local smoke test: enable draft and confirm redirect to /en-US/home-page.
 * Usage: bun run scripts/smoke-macro-preview.ts
 */
import { MACRO_HOME_SLUG } from "../lib/macro-home/content";

const secret = process.env.CONTENTFUL_PREVIEW_SECRET;
const port = process.env.PORT ?? "3000";
const origin = process.env.SMOKE_PREVIEW_ORIGIN ?? `http://localhost:${port}`;

if (!secret) {
  console.error("Set CONTENTFUL_PREVIEW_SECRET in .env");
  process.exit(1);
}

const url = `${origin}/api/enable-draft?ctype=uniquePage&slug=${MACRO_HOME_SLUG}&locale=en-US&secret=${encodeURIComponent(secret)}`;

const response = await fetch(url, { redirect: "manual" });

console.log(`GET ${url.replace(secret, "***")}`);
console.log(`Status: ${response.status}`);
console.log(`Location: ${response.headers.get("location") ?? "(none)"}`);

if (response.status !== 307 && response.status !== 302) {
  const body = await response.text();
  if (body) console.log(body.slice(0, 200));
  process.exit(1);
}

const location = response.headers.get("location") ?? "";
if (!location.includes("/en-US/home-page")) {
  console.error("Expected redirect to /en-US/home-page");
  process.exit(1);
}

console.log("\n✓ Draft enable + home-page redirect OK");
