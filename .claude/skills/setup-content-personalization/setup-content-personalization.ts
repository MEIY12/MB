/**
 * Content Personalization Setup Script
 *
 * Provisions Contentful Personalization (Ninetailed) for this project's space:
 * installs the marketplace app via the Management API, resolves the Ninetailed
 * organization, creates (or reuses) a data bucket for this space, connects this
 * space/environment to it, and writes the resolved values into .env. Safe to
 * re-run — every mutating step tolerates "already exists".
 *
 * Prerequisites:
 * - Set the following environment variables in your .env file:
 *   - CONTENTFUL_ORG_ID
 *   - CONTENTFUL_SPACE_ID
 *   - CONTENTFUL_ENVIRONMENT_ID (optional, defaults to 'master')
 *   - CONTENTFUL_MANAGEMENT_API_TOKEN
 *
 * Usage:
 *   bun run .claude/skills/setup-content-personalization/setup-content-personalization.ts
 */
import { getEnvironment, getOrgId, getSpaceId } from "../../../lib/contentful/env";

const spaceId = getSpaceId();
const environmentId = getEnvironment();
const orgId = getOrgId();
const managementToken = process.env.CONTENTFUL_MANAGEMENT_API_TOKEN;

if (!spaceId || !orgId || !managementToken) {
  console.error(`
╔════════════════════════════════════════════════════════════════╗
║                    Missing Configuration                       ║
╠════════════════════════════════════════════════════════════════╣
║ Please add the following to your .env file:                    ║
║                                                                ║
║   CONTENTFUL_ORG_ID=your-org-id                                ║
║   CONTENTFUL_SPACE_ID=your-space-id                            ║
║   CONTENTFUL_MANAGEMENT_API_TOKEN=CFPAT-xxx                    ║
╚════════════════════════════════════════════════════════════════╝
`);
  process.exit(1);
}

const CMA_BASE = "https://api.contentful.com";
const NT_MANAGEMENT_API_URL = "https://management.ninetailed.co";
const NT_INTEGRATION_API_URL = "https://integration.ninetailed.co";

// Contentful's global marketplace app-definition ID for Contentful Personalization
// (Ninetailed). This is the same for every org/space — not something to look up.
const PERSONALIZATION_APP_ID = "4QYnIIKna8TpXegJp3oSBi";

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

  // 204 No Content (DELETE) has no body to parse.
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

/**
 * Thin wrapper around Ninetailed's management/integration APIs. Ninetailed
 * accepts the same Contentful CMA token as bearer auth, so no separate
 * credential is needed. Unlike `cma()`, this does not throw on every non-ok
 * response — the data-bucket and connection calls below need to tell a real
 * failure apart from a 409 "already exists", so the status is returned to
 * the caller instead.
 */
async function ninetailed<T>(
  baseUrl: string,
  path: string,
  init?: RequestInit
): Promise<{ status: number; body: T | undefined }> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${managementToken}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  const body = response.status === 204 ? undefined : ((await response.json()) as T);
  return { status: response.status, body };
}

/** True for any 2xx status — Ninetailed's create endpoints return 200 or 201 depending on the call. */
function isOk(status: number): boolean {
  return status >= 200 && status < 300;
}

/**
 * Upserts key=value lines in place in .env, preserving every other line
 * (comments, ordering, unrelated vars) untouched. Appends a line if the key
 * isn't present. Unlike setup-content-preview (API calls only), this script
 * also writes a local file — same idea as `bun run generate:types` writing
 * generated type files, kept to a plain regex line-replace rather than a
 * full dotenv-parsing dependency.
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
  // 1. Install the Contentful Personalization marketplace app (idempotent PUT).
  await cma(
    `/spaces/${spaceId}/environments/${environmentId}/app_installations/${PERSONALIZATION_APP_ID}`,
    {
      method: "PUT",
      headers: {
        "X-Contentful-Marketplace":
          "i-accept-end-user-license-agreement,i-accept-marketplace-terms-of-service,i-accept-privacy-policy",
      },
      body: JSON.stringify({ parameters: {} }),
    }
  );
  console.log("✓ Contentful Personalization app installed");

  // 2. Resolve the Ninetailed organization tied to this Contentful org.
  const { body: orgResponse } = await ninetailed<{ data: { id: string } }>(
    NT_MANAGEMENT_API_URL,
    `/v1/organizations/${orgId}`
  );
  const ntOrgId = orgResponse?.data.id;
  if (!ntOrgId) {
    throw new Error(`Failed to resolve Ninetailed organization for Contentful org ${orgId}`);
  }
  console.log(`✓ Ninetailed organization resolved (${ntOrgId})`);

  // 3. Create (or reuse) a data bucket deterministically named/slugged after this space.
  const bucketSlug = `space-${spaceId}`;
  const bucketName = `Space ${spaceId}`;
  const bucketResult = await ninetailed(
    NT_MANAGEMENT_API_URL,
    `/v1/organizations/${ntOrgId}/data_buckets`,
    {
      method: "POST",
      body: JSON.stringify({ name: bucketName, slug: bucketSlug }),
    }
  );
  // 409 means the bucket already exists; the slug is deterministic so no re-fetch is needed.
  if (!isOk(bucketResult.status) && bucketResult.status !== 409) {
    throw new Error(`Failed to create data bucket (status ${bucketResult.status})`);
  }
  console.log(
    bucketResult.status === 409
      ? `✓ Data bucket already exists (${bucketSlug})`
      : `✓ Data bucket created (${bucketSlug})`
  );

  // 4. Connect this Contentful space+environment to the data bucket.
  // ponytail: environmentId is the "master" alias (see create-space) and is sent
  // to Ninetailed as-is rather than resolved to the environment behind it via
  // the contentful-management SDK — add alias resolution only if Ninetailed
  // turns out to need the concrete environment id.
  const connectionResult = await ninetailed(
    NT_INTEGRATION_API_URL,
    `/v2/organizations/${ntOrgId}/connections`,
    {
      method: "POST",
      body: JSON.stringify({ spaceId, environmentId, dataBucket: bucketSlug }),
    }
  );
  if (!isOk(connectionResult.status) && connectionResult.status !== 409) {
    throw new Error(`Failed to create connection (status ${connectionResult.status})`);
  }
  console.log(
    connectionResult.status === 409 ? "✓ Connection already exists" : "✓ Connection created"
  );

  // 5. Flip the feature flag on. The Optimization SDK reuses the existing
  // CONTENTFUL_SPACE_ID/CONTENTFUL_ENVIRONMENT_ID — nothing else to write.
  await updateEnvFile({
    ENABLE_CONTENTFUL_P13N: "true",
  });
  console.log("✓ .env updated");

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║            Content Personalization Setup Complete              ║
╠════════════════════════════════════════════════════════════════╣
║ Ninetailed org:   ${ntOrgId.padEnd(46)} ║
║ Data bucket:      ${bucketSlug.padEnd(46)} ║
║                                                                  ║
║ Restart 'bun run dev' to pick up the updated .env.              ║
╚════════════════════════════════════════════════════════════════╝
`);
}

main().catch((error: Error) => {
  console.error("Content Personalization setup failed:", error.message);
  process.exit(1);
});
