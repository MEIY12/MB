/**
 * Contentful Space Setup Script
 *
 * This script imports content types and entries from content-setup.json into your Contentful space.
 * It uses the contentful-import package and is designed to work with Bun.
 *
 * Prerequisites:
 * - Set the following environment variables in your .env file:
 *   - CONTENTFUL_SPACE_ID
 *   - CONTENTFUL_MANAGEMENT_API_TOKEN
 *   - CONTENTFUL_ENVIRONMENT_ID (optional, defaults to 'master')
 *
 * Usage:
 *   bun run setup
 */
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

import { getEnvironment } from "../lib/contentful/env";

// Use require() for contentful-import due to ESM/CJS compatibility issues with Bun
// eslint-disable-next-line @typescript-eslint/no-require-imports
const contentfulImport = require("contentful-import");

const spaceId = process.env.CONTENTFUL_SPACE_ID;
const managementToken = process.env.CONTENTFUL_MANAGEMENT_API_TOKEN;
const environmentId = getEnvironment();

// Validate required environment variables
if (!spaceId || !managementToken) {
  console.error(`
╔════════════════════════════════════════════════════════════════╗
║                    Missing Configuration                       ║
╠════════════════════════════════════════════════════════════════╣
║ Please add the following credentials to your .env file:        ║
║                                                                ║
║   CONTENTFUL_SPACE_ID=your-space-id                            ║
║   CONTENTFUL_MANAGEMENT_API_TOKEN=CFPAT-xxx                    ║
║   CONTENTFUL_ENVIRONMENT_ID=master (optional)                    ║
║                                                                ║
║ Then run the setup command:                                    ║
║   bun run setup                                                ║
╚════════════════════════════════════════════════════════════════╝
`);
  process.exit(1);
}

const contentFile = resolve(dirname(fileURLToPath(import.meta.url)), "content-setup.json");

console.log(`
╔════════════════════════════════════════════════════════════════╗
║              Contentful Space Setup                            ║
╠════════════════════════════════════════════════════════════════╣
║ Space ID:     ${spaceId.padEnd(48)} ║
║ Environment:  ${environmentId.padEnd(48)} ║
║ Content File: content-setup.json                                     ║
╚════════════════════════════════════════════════════════════════╝
`);

const importOptions = {
  spaceId,
  environmentId,
  managementToken,
  contentFile,
};

contentfulImport(importOptions)
  .then(() => {
    console.log(`
╔════════════════════════════════════════════════════════════════╗
║                       Setup Complete!                          ║
╠════════════════════════════════════════════════════════════════╣
║ The content model and entries have been imported successfully. ║
║                                                                ║
║ Next steps:                                                    ║
║   1. Run 'bun run generate:types' to generate TypeScript types ║
║   2. Run 'bun run dev' to start the development server         ║
╚════════════════════════════════════════════════════════════════╝
`);
  })
  .catch((error: Error) => {
    console.error(`
╔════════════════════════════════════════════════════════════════╗
║                       Setup Failed                             ║
╠════════════════════════════════════════════════════════════════╣
║ An error occurred during the import process.                   ║
╚════════════════════════════════════════════════════════════════╝
`);
    console.error("Error details:", error.message);
    process.exit(1);
  });
