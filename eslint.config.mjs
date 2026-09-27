/**
 * ESLint Config
 *
 * Extends Next.js core-web-vitals + typescript configs and enforces the
 * `@/lib/contentful` public-barrel import pattern for app/component code.
 */
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Agent skills (bundled binaries, not app source)
    ".agents/**",
  ]),
  // Teach the public barrel pattern: routes and components import from @/lib/contentful only.
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    ignores: ["app/api/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/lib/contentful/queries",
                "@/lib/contentful/utils",
                "@/lib/contentful/config",
                "@/lib/contentful/client",
                "@/lib/contentful/env",
                "@/lib/contentful/query-errors",
                "@/lib/contentful/seo",
                "@/lib/contentful/page-helpers",
                "@/lib/contentful/slug-page",
              ],
              message:
                "Import from the public barrel `@/lib/contentful` instead of internal module paths. Type-only imports may use `@/lib/contentful/types`.",
            },
          ],
        },
      ],
    },
  },
  // Route Handlers must not import the UI-bearing barrel (`ContentSlugPage` → registry → DS).
  // Data helpers are imported from internal modules instead.
  {
    files: ["app/api/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/contentful",
              message:
                "API routes must import data helpers from `@/lib/contentful/{config,queries,utils,…}` — the barrel pulls in React UI via ContentSlugPage.",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
