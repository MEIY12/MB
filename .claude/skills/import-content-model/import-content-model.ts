/**
 * Content Model Import Script
 *
 * Imports content types (and, unless --content-model-only is passed, entries
 * and assets) from setup/content-setup.json into your Contentful space, by
 * shelling out to the contentful-cli tool.
 *
 * Prerequisites:
 * - contentful-cli installed globally: `npm install -g contentful-cli`
 * - Set the following environment variables in your .env file:
 *   - CONTENTFUL_SPACE_ID
 *   - CONTENTFUL_MANAGEMENT_API_TOKEN
 *   - CONTENTFUL_ENVIRONMENT_ID (optional, defaults to 'master')
 *
 * Usage:
 *   bun run .claude/skills/import-content-model/import-content-model.ts [--content-model-only]
 */
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

import { getEnvironment, getSpaceId } from "../../../lib/contentful/env";

const spaceId = getSpaceId();
const environmentId = getEnvironment();
const managementToken = process.env.CONTENTFUL_MANAGEMENT_API_TOKEN;

if (!spaceId || !managementToken) {
  console.error(`
╔════════════════════════════════════════════════════════════════╗
║                    Missing Configuration                       ║
╠════════════════════════════════════════════════════════════════╣
║ Please add the following to your .env file:                    ║
║                                                                ║
║   CONTENTFUL_SPACE_ID=your-space-id                            ║
║   CONTENTFUL_MANAGEMENT_API_TOKEN=CFPAT-xxx                    ║
╚════════════════════════════════════════════════════════════════╝
`);
  process.exit(1);
}

const contentModelOnly = process.argv.includes("--content-model-only");
const contentFile = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "setup",
  "content-setup.json"
);

async function commandExists(command: string): Promise<boolean> {
  const proc = Bun.spawn(["which", command], { stdout: "ignore", stderr: "ignore" });
  return (await proc.exited) === 0;
}

async function main() {
  if (!(await commandExists("contentful"))) {
    console.error(`
╔════════════════════════════════════════════════════════════════╗
║                  contentful-cli Not Found                      ║
╠════════════════════════════════════════════════════════════════╣
║ This skill shells out to the Contentful CLI. Install it, then  ║
║ re-run:                                                        ║
║                                                                ║
║   npm install -g contentful-cli                                ║
╚════════════════════════════════════════════════════════════════╝
`);
    process.exit(1);
  }

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║              Content Model Import                              ║
╠════════════════════════════════════════════════════════════════╣
║ Space ID:     ${spaceId.padEnd(48)} ║
║ Environment:  ${environmentId.padEnd(48)} ║
║ Mode:         ${(contentModelOnly ? "content model only" : "content model + content").padEnd(48)} ║
╚════════════════════════════════════════════════════════════════╝
`);

  const args = [
    "space",
    "import",
    `--space-id=${spaceId}`,
    `--environment-id=${environmentId}`,
    `--management-token=${managementToken}`,
    `--content-file=${contentFile}`,
  ];
  if (contentModelOnly) {
    args.push("--content-model-only");
  }

  const proc = Bun.spawn(["contentful", ...args], {
    stdout: "inherit",
    stderr: "inherit",
  });
  const exitCode = await proc.exited;

  if (exitCode !== 0) {
    throw new Error(`contentful-cli exited with code ${exitCode}`);
  }

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║                       Import Complete                          ║
╠════════════════════════════════════════════════════════════════╣
║ Next: run 'bun run generate:types' to generate TypeScript types║
╚════════════════════════════════════════════════════════════════╝
`);
}

main().catch((error: Error) => {
  console.error("Content model import failed:", error.message);
  process.exit(1);
});
