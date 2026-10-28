/**
 * App Setup Script
 *
 * Installs the marketplace apps this project's demos rely on: Phosphor Icon,
 * Color Picker, Image Focal Point, Theme Config, Tasks, and Operating Hours. Each install is an
 * idempotent PUT via the Management API — safe to re-run.
 *
 * Prerequisites:
 * - Set the following environment variables in your .env file:
 *   - CONTENTFUL_SPACE_ID
 *   - CONTENTFUL_ENVIRONMENT_ID (optional, defaults to 'master')
 *   - CONTENTFUL_MANAGEMENT_API_TOKEN
 *
 * Usage:
 *   bun run .claude/skills/setup-apps/setup-apps.ts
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

const APPS: { id: string; name: string; parameters: Record<string, unknown> }[] = [
  {
    id: "mTgsS49vytEQZvNWn2hXO",
    name: "Phosphor Icon",
    parameters: {
      enabledWeights: '["regular","fill"]',
      managedFieldId: "icon",
      positionOptions: '["start","end"]',
      managedFieldName: "Icon",
      selectedIconNames: "[]",
      iconAvailabilityMode: "all",
      selectedContentTypeIds: ["navigationItem"],
    },
  },
  {
    id: "4Vy3oAINwRgnxakoTz06tG",
    name: "Color Picker",
    parameters: {
      themes: [
        {
          id: "default",
          name: "Default",
          colors: [
            { id: "b05628c8-b678-47b2-ba4a-113a7efdfd7f", name: "Black", value: "#000000" },
            { id: "60ef5d8c-d319-4453-bbfb-940488d2b880", name: "White", value: "#ffffff" },
          ],
        },
      ],
    },
  },
  {
    id: "342Q2DqCjmsdN5BJCEPkrJ",
    name: "Image Focal Point",
    parameters: {},
  },
  {
    // Field editor for `banner.contentPosition` (assigned via editorInterfaces in content-setup.json)
    id: "2ODNwxJF7SfcvZrOcZCb3D",
    name: "Theme Config",
    parameters: {},
  },
  {
    // Sidebar widget on every content type (see editorInterfaces in content-setup.json)
    id: "7CPoljE4C0HpsVZ7a7HrZG",
    name: "Tasks",
    parameters: {},
  },
  {
    id: "5fz65P27iDtUFLF3LQwOdW",
    name: "Operating Hours",
    parameters: {
      clockFormat: "12h",
      defaultHours: {
        monday: { slots: [{ open: "09:00", close: "17:00" }], isOpen: true, is24Hours: false },
        tuesday: { slots: [{ open: "09:00", close: "17:00" }], isOpen: true, is24Hours: false },
        wednesday: { slots: [{ open: "09:00", close: "17:00" }], isOpen: true, is24Hours: false },
        thursday: { slots: [{ open: "09:00", close: "17:00" }], isOpen: true, is24Hours: false },
        friday: { slots: [{ open: "09:00", close: "17:00" }], isOpen: true, is24Hours: false },
        saturday: { slots: [], isOpen: false, is24Hours: false },
        sunday: { slots: [], isOpen: false, is24Hours: false },
      },
      managedFieldId: "operatingHours",
      managedFieldName: "Operating hours",
      useCustomDefaults: true,
      selectedContentTypeIds: ["location"],
    },
  },
];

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

async function main() {
  for (const app of APPS) {
    await cma(`/spaces/${spaceId}/environments/${environmentId}/app_installations/${app.id}`, {
      method: "PUT",
      headers: {
        "X-Contentful-Marketplace":
          "i-accept-end-user-license-agreement,i-accept-marketplace-terms-of-service,i-accept-privacy-policy",
      },
      body: JSON.stringify({ parameters: app.parameters }),
    });
    console.log(`✓ ${app.name} installed`);
  }

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║                  App Setup Complete                            ║
╠════════════════════════════════════════════════════════════════╣
║ Installed ${String(APPS.length).padStart(2)} apps into space '${spaceId}'${" ".repeat(Math.max(0, 20 - spaceId.length))}║
╚════════════════════════════════════════════════════════════════╝
`);
}

main().catch((error: Error) => {
  console.error("App setup failed:", error.message);
  process.exit(1);
});
