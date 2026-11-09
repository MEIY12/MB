/**
 * Space Creation Script
 *
 * Creates a new Contentful space under CONTENTFUL_ORG_ID and runs everything on
 * the default `master` environment (no `main`/`empty` environments, no alias:
 * environment aliases currently break personalization). Pass `--with-environments`
 * to opt back in: `master` becomes an alias of `main` (skipped if the org's plan
 * has no aliasing) and an `empty` environment is created alongside it.
 * Always writes CONTENTFUL_ENVIRONMENT_ID=master, creates an API key for CDA/CPA
 * access, and writes every resolved value into .env. Generates
 * CONTENTFUL_PREVIEW_SECRET if one isn't already set.
 *
 * Prerequisites:
 * - Set the following environment variables in your .env file:
 *   - CONTENTFUL_ORG_ID
 *   - CONTENTFUL_MANAGEMENT_API_TOKEN
 *
 * Usage:
 *   bun run .claude/skills/create-space/create-space.ts --name="Some Space Name" [--with-environments]
 */
import { getOrgId } from "../../../lib/contentful/env";

const orgId = getOrgId();
const managementToken = process.env.CONTENTFUL_MANAGEMENT_API_TOKEN;

if (!orgId || !managementToken) {
  console.error(`
╔════════════════════════════════════════════════════════════════╗
║                    Missing Configuration                       ║
╠════════════════════════════════════════════════════════════════╣
║ Please add the following to your .env file:                    ║
║                                                                ║
║   CONTENTFUL_ORG_ID=your-org-id                                ║
║   CONTENTFUL_MANAGEMENT_API_TOKEN=CFPAT-xxx                    ║
╚════════════════════════════════════════════════════════════════╝
`);
  process.exit(1);
}

const nameArg = process.argv.find((arg) => arg.startsWith("--name="));
const spaceName = nameArg?.slice("--name=".length);

if (!spaceName) {
  console.error(`
╔════════════════════════════════════════════════════════════════╗
║                     Missing Space Name                         ║
╠════════════════════════════════════════════════════════════════╣
║ Usage:                                                          ║
║   bun run .claude/skills/create-space/create-space.ts \\        ║
║     --name="Some Space Name"                                    ║
╚════════════════════════════════════════════════════════════════╝
`);
  process.exit(1);
}

/**
 * Default: no `master` → `main` alias and no `empty` env — use the default `master` only
 * (aliases currently break personalization). `--with-environments` opts back in.
 */
const skipEnvironments = !process.argv.includes("--with-environments");

const CMA_BASE = "https://api.contentful.com";
const MAIN_ENV_ID = "main";
const EMPTY_ENV_ID = "empty";
const READY_POLL_TIMEOUT_MS = 2 * 60 * 1000;
const READY_POLL_INTERVAL_MS = 2000;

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

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

type SpaceResponse = { sys: { id: string } };
type EnvironmentResponse = { sys: { id: string; status: { sys: { id: string } } } };
type ApiKeyResponse = {
  accessToken: string;
  preview_api_key: { sys: { id: string } };
};
type PreviewApiKeyResponse = { accessToken: string };

/** Waits for an environment to leave "queued"/"in progress" and become "ready". */
async function waitUntilReady(spaceId: string, environmentId: string): Promise<void> {
  const deadline = Date.now() + READY_POLL_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const env = await cma<EnvironmentResponse>(`/spaces/${spaceId}/environments/${environmentId}`);
    if (env.sys.status.sys.id === "ready") {
      return;
    }
    await new Promise((r) => setTimeout(r, READY_POLL_INTERVAL_MS));
  }

  throw new Error(`Environment "${environmentId}" did not become ready in time`);
}

/**
 * Upserts key=value lines in place in .env, preserving every other line
 * (comments, ordering, unrelated vars) untouched. Appends a line if the key
 * isn't present. Matches setup-content-personalization's updateEnvFile().
 */
async function updateEnvFile(values: Record<string, string>): Promise<void> {
  const envPath = `${process.cwd()}/.env`;
  const file = Bun.file(envPath);
  const content = (await file.exists()) ? await file.text() : "";
  const lines = content.split("\n");

  for (const [key, value] of Object.entries(values)) {
    const pattern = new RegExp(`^${key}=.*$`);
    const index = lines.findIndex((line) => pattern.test(line));

    if (index === -1) {
      lines.push(`${key}=${value}`);
    } else {
      lines[index] = `${key}=${value}`;
    }
  }

  await Bun.write(envPath, lines.join("\n"));
}

async function main() {
  // 1. Create the space under the target org.
  const space = await cma<SpaceResponse>("/spaces", {
    method: "POST",
    headers: { "X-Contentful-Organization": orgId },
    body: JSON.stringify({ name: spaceName }),
  });
  const spaceId = space.sys.id;
  console.log(`✓ Space created (${spaceId})`);

  // 2. Opt in to environment aliases: "master" becomes an alias and the real
  // environment is renamed "main". The app always targets the "master" alias
  // (CONTENTFUL_ENVIRONMENT_ID=master) so the pointer can be repointed in
  // Contentful without touching .env. Not every plan supports aliasing, so
  // this is non-fatal — without it "master" is simply the real environment.
  const environmentId = "master";
  let aliasCreated = false;
  if (!skipEnvironments)
    try {
      await cma(`/spaces/${spaceId}/optin/environment-aliases`, {
        method: "PUT",
        body: JSON.stringify({ newEnvironmentId: MAIN_ENV_ID }),
      });
      await waitUntilReady(spaceId, MAIN_ENV_ID);
      aliasCreated = true;
      console.log(`✓ "master" aliased to environment "${MAIN_ENV_ID}"`);
    } catch (error) {
      console.warn(
        `⚠ Could not enable aliases, continuing with plain "master": ${(error as Error).message}`
      );
    }

  // 3. Create an "empty" environment alongside it. Also non-fatal.
  let emptyEnvCreated = false;
  if (!skipEnvironments)
    try {
      await cma(`/spaces/${spaceId}/environments/${EMPTY_ENV_ID}`, {
        method: "PUT",
        body: JSON.stringify({ name: EMPTY_ENV_ID }),
      });
      await waitUntilReady(spaceId, EMPTY_ENV_ID);
      emptyEnvCreated = true;
      console.log(`✓ Environment "${EMPTY_ENV_ID}" created`);
    } catch (error) {
      console.warn(`⚠ Could not create "${EMPTY_ENV_ID}" environment: ${(error as Error).message}`);
    }

  // 4. Create an API key for CDA/CPA access, enabled on every environment and
  // alias that exists: "master", plus "main" (alias) and "empty" if created.
  const keyEnvironmentIds = [
    "master",
    ...(aliasCreated ? [MAIN_ENV_ID] : []),
    ...(emptyEnvCreated ? [EMPTY_ENV_ID] : []),
  ];
  const apiKey = await cma<ApiKeyResponse>(`/spaces/${spaceId}/api_keys`, {
    method: "POST",
    body: JSON.stringify({
      name: spaceName,
      environments: keyEnvironmentIds.map((id) => ({
        sys: { type: "Link", linkType: "Environment", id },
      })),
    }),
  });
  const previewApiKey = await cma<PreviewApiKeyResponse>(
    `/spaces/${spaceId}/preview_api_keys/${apiKey.preview_api_key.sys.id}`
  );
  console.log("✓ API key created (CDA + CPA tokens)");

  // 5. Generate a preview secret only if one isn't already set.
  const previewSecret = process.env.CONTENTFUL_PREVIEW_SECRET || crypto.randomUUID();

  // 6. Write everything the app needs to .env.
  await updateEnvFile({
    CONTENTFUL_SPACE_ID: spaceId,
    CONTENTFUL_ENVIRONMENT_ID: environmentId,
    CONTENTFUL_DELIVERY_API_TOKEN: apiKey.accessToken,
    CONTENTFUL_PREVIEW_API_TOKEN: previewApiKey.accessToken,
    CONTENTFUL_PREVIEW_SECRET: previewSecret,
  });
  console.log("✓ .env updated");

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║                  Space Creation Complete                       ║
╠════════════════════════════════════════════════════════════════╣
║ Space ID:      ${spaceId.padEnd(48)} ║
║ Environment:   ${environmentId.padEnd(48)} ║
║ "master" →     ${(aliasCreated ? `alias of "${MAIN_ENV_ID}"` : "plain environment (no alias)").padEnd(48)} ║
║ "empty" env:   ${(emptyEnvCreated ? "yes" : "no").padEnd(48)} ║
╚════════════════════════════════════════════════════════════════╝

Open space: https://app.contentful.com/spaces/${spaceId}/environments/${environmentId}
`);
}

main().catch((error: Error) => {
  console.error("Space creation failed:", error.message);
  process.exit(1);
});
