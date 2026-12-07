/**
 * Quick checklist for Banco Macro live preview (kernel-aligned).
 *
 * Usage: bun run scripts/verify-macro-preview-env.ts
 */
const required = [
  "CONTENTFUL_SPACE_ID",
  "CONTENTFUL_ENVIRONMENT_ID",
  "CONTENTFUL_PREVIEW_API_TOKEN",
  "CONTENTFUL_PREVIEW_SECRET",
] as const;

let ok = true;

for (const key of required) {
  const value = process.env[key];
  if (!value?.trim()) {
    console.error(`✗ Missing ${key}`);
    ok = false;
  } else {
    console.log(`✓ ${key}`);
  }
}

if (!ok) {
  console.error("\nCopy .env.example → .env and fill CPA + preview secret.");
  console.error("Guide: docs/contentful/banco-macro-live-preview.md\n");
  process.exit(1);
}

console.log("\nNext: bun run scripts/print-preview-urls.ts");
console.log("Doc:  docs/contentful/banco-macro-live-preview.md\n");
