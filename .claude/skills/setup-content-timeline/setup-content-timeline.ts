/**
 * Content Timeline Setup Script
 *
 * Enables Contentful's Timeline feature (scheduled Releases + Timeline preview)
 * for this project's space/environment via the Management API. No content is
 * created — this only flips a space-level UI Config setting, same as clicking
 * through Settings → Timeline in the Contentful web app would.
 *
 * Prerequisites:
 * - Set the following environment variables in your .env file:
 *   - CONTENTFUL_SPACE_ID
 *   - CONTENTFUL_ENVIRONMENT_ID (optional, defaults to 'master')
 *   - CONTENTFUL_MANAGEMENT_API_TOKEN
 *
 * Usage:
 *   bun run .claude/skills/setup-content-timeline/setup-content-timeline.ts
 */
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

const CMA_BASE = "https://api.contentful.com";
const UI_CONFIG_PATH = `/spaces/${spaceId}/environments/${environmentId}/ui_config`;

/** Thin wrapper around the CMA REST API — Bearer auth + JSON handling. */
async function cma<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${CMA_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${managementToken}`,
      "Content-Type": "application/vnd.contentful.management.v1+json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`CMA ${init?.method ?? "GET"} ${path} failed (${response.status}): ${body}`);
  }

  return response.json() as Promise<T>;
}

type UIConfigSys = { version: number };
// UIConfig's `timeline` field isn't in the CMA's public OpenAPI spec yet, so it's
// typed loosely here rather than pulled from `contentful-management`'s UIConfigProps.
type UIConfig = { sys: UIConfigSys } & Record<string, unknown>;

const UI_CONFIG_READY_RETRIES = 5;
const UI_CONFIG_READY_RETRY_DELAY_MS = 5000;

/**
 * On a just-created environment, UIConfig doesn't exist yet — the CMA 404s
 * with "UIConfig does not exist" until something (another API call, or a
 * visit to the space in the web app) lazily creates it. Retry with a fixed
 * delay rather than failing immediately, since this settles within ~30s in
 * practice (e.g. by the time create-space's other setup steps finish).
 */
async function fetchUiConfigWhenReady(): Promise<UIConfig> {
  for (let attempt = 1; attempt <= UI_CONFIG_READY_RETRIES; attempt++) {
    try {
      return await cma<UIConfig>(UI_CONFIG_PATH);
    } catch (error) {
      const isNotFound = (error as Error).message.includes("UIConfig does not exist");
      if (!isNotFound || attempt === UI_CONFIG_READY_RETRIES) {
        throw error;
      }
      console.log(
        `… UIConfig not ready yet on a fresh environment, retrying (${attempt}/${UI_CONFIG_READY_RETRIES})`
      );
      await new Promise((r) => setTimeout(r, UI_CONFIG_READY_RETRY_DELAY_MS));
    }
  }
  throw new Error("unreachable");
}

async function main() {
  // 1. Fetch the current UI Config — the PUT below must round-trip every
  // existing field (homeViews, entryListViews, etc.) or Contentful will drop them.
  const uiConfig = await fetchUiConfigWhenReady();

  // 2. Merge in the timeline field and PUT it back, versioned via the sys header
  // (same pattern the CMA uses for every other space-level config resource).
  await cma<UIConfig>(UI_CONFIG_PATH, {
    method: "PUT",
    headers: { "X-Contentful-Version": String(uiConfig.sys.version) },
    body: JSON.stringify({
      ...uiConfig,
      sys: undefined,
      timeline: {
        mode: "timeline",
        timelineConfig: {
          entityScheduling: "enabled",
        },
      },
    }),
  });

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║              Content Timeline Setup Complete                   ║
╠════════════════════════════════════════════════════════════════╣
║ Timeline enabled for space '${spaceId}'${" ".repeat(Math.max(0, 22 - spaceId.length))}║
║ Environment: '${environmentId}'${" ".repeat(Math.max(0, 36 - environmentId.length))}║
╚════════════════════════════════════════════════════════════════╝
`);
}

main().catch((error: Error) => {
  console.error("Content Timeline setup failed:", error.message);
  process.exit(1);
});
