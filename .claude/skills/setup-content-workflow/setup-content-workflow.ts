/**
 * Content Workflow Setup Script
 *
 * Installs Contentful's Workflows app and creates (or updates) a single
 * "Content Review" workflow definition, scoped to whichever content types
 * are passed in (default: all content types in the space/environment).
 *
 * Steps default to "In Progress, Needs Review, Ready to Publish" — a step
 * named exactly "Needs Review" (case-insensitive, so this also applies to a
 * custom `--steps` list that keeps the name) automatically gets a `task`
 * action assigned to the CMA token's own user, so entries landing on that
 * step create a Contentful task.
 *
 * Each step gets a color (Contentful's `cf-color-1`..`cf-color-6` annotations), assigned
 * by position and cycling if there are more than six steps.
 *
 * The Workflows sidebar widget is reconciled against the scope: added to the in-scope content
 * types' sidebars if missing, removed from every other content type. `--remove` skips the
 * workflow entirely and strips the widget from all content types (used when a user opts out,
 * since `setup/content-setup.json` may carry the widget for an app that was never installed).
 *
 * Install, workflow-definition write, and sidebar reconcile are idempotent — safe to re-run.
 *
 * Prerequisites:
 * - Set the following environment variables in your .env file:
 *   - CONTENTFUL_SPACE_ID
 *   - CONTENTFUL_ENVIRONMENT_ID (optional, defaults to 'master')
 *   - CONTENTFUL_MANAGEMENT_API_TOKEN
 *
 * Usage:
 *   bun run .claude/skills/setup-content-workflow/setup-content-workflow.ts [options]
 *
 * Options:
 *   --content-types=<id1,id2,...>   Scope the workflow to these content types (default: all)
 *   --steps=<Name1,Name2,...>       Ordered step names (default: "In Progress,Needs Review,Ready to Publish")
 *   --remove                        Opt-out mode: only remove the Workflows widget from all sidebars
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

const WORKFLOWS_APP_ID = "IzXGEKn1YcF831Z2r6TtN";
const WORKFLOW_NAME = "Content Review";
const DEFAULT_STEPS = ["In Progress", "Needs Review", "Ready to Publish"];
const NEEDS_REVIEW_BODY = "Please review this entry before it moves to Ready to Publish.";

/** Step colors by position — Contentful renders `cf-color-N` (N = 1..6) annotations as step colors. */
const STEP_COLOR_COUNT = 6;
const removeOnly = process.argv.includes("--remove");

const contentTypesArg = process.argv.find((arg) => arg.startsWith("--content-types="));
const contentTypeFilter = contentTypesArg
  ?.slice("--content-types=".length)
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

const stepsArg = process.argv.find((arg) => arg.startsWith("--steps="));
const stepNames = stepsArg
  ? stepsArg
      .slice("--steps=".length)
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean)
  : DEFAULT_STEPS;

const CMA_BASE = "https://api.contentful.com";

type Sys = { id: string; version?: number };
type ContentTypeItem = { sys: Sys };
type Collection<T> = { total: number; items: T[] };
type WorkflowStepAction = {
  type: "task";
  configuration: {
    assignee: { sys: { type: "Link"; linkType: "User"; id: string } };
    body: string;
  };
};
type WorkflowStep = {
  id?: string;
  name: string;
  annotations?: string[];
  actions?: WorkflowStepAction[];
};
type SidebarWidget = { widgetNamespace: string; widgetId: string; settings?: unknown };
type EditorInterface = {
  sys: Sys & { contentType: { sys: { id: string } } };
  sidebar?: SidebarWidget[];
};
type WorkflowDefinition = {
  sys: Sys;
  name: string;
  description?: string;
  steps: WorkflowStep[];
  appliesTo?: {
    type: "Link";
    linkType: "Entry";
    validations: Array<{ linkContentType: string[] }>;
  }[];
  flowType?: "no_restriction" | "strict_neighbor";
  startOnEntityCreation?: boolean;
};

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

async function resolveContentTypeIds(): Promise<string[]> {
  if (contentTypeFilter?.length) {
    return contentTypeFilter;
  }

  const page = await cma<Collection<ContentTypeItem>>(
    `/spaces/${spaceId}/environments/${environmentId}/content_types?limit=1000`
  );
  return page.items.map((item) => item.sys.id);
}

/** The CMA token's own user — used as the default assignee for the "Needs Review" task action. */
async function getCurrentUserId(): Promise<string> {
  const user = await cma<{ sys: Sys }>("/users/me");
  return user.sys.id;
}

/**
 * Builds the step list. `existingSteps` lets a re-run reuse step ids by name — a step sent
 * without an id is created fresh, which would orphan entries sitting on the old step.
 */
function buildSteps(assigneeId: string, existingSteps: WorkflowStep[] = []): WorkflowStep[] {
  return stepNames.map((name, index) => {
    const id = existingSteps.find((step) => step.name === name)?.id;
    const base = {
      ...(id && { id }),
      name,
      annotations: [`cf-color-${(index % STEP_COLOR_COUNT) + 1}`],
    };
    if (name.toLowerCase() === "needs review") {
      return {
        ...base,
        actions: [
          {
            type: "task",
            configuration: {
              assignee: { sys: { type: "Link", linkType: "User", id: assigneeId } },
              body: NEEDS_REVIEW_BODY,
            },
          },
        ],
      };
    }
    return base;
  });
}

/**
 * Makes each content type's sidebar match the scope: Workflows widget present if in scope,
 * absent otherwise. Only writes editor interfaces that actually need to change.
 */
async function reconcileSidebars(
  inScope: Set<string>
): Promise<{ added: number; removed: number }> {
  const base = `/spaces/${spaceId}/environments/${environmentId}`;
  const page = await cma<Collection<EditorInterface>>(`${base}/editor_interfaces?limit=1000`);
  let added = 0;
  let removed = 0;

  for (const editorInterface of page.items) {
    const contentTypeId = editorInterface.sys.contentType.sys.id;
    const sidebar = editorInterface.sidebar;
    // No custom sidebar means Contentful's default — nothing of ours to remove, and writing
    // just our widget would wipe the defaults, so leave it alone.
    if (!sidebar) continue;

    const hasWidget = sidebar.some((w) => w.widgetId === WORKFLOWS_APP_ID);
    const wantWidget = inScope.has(contentTypeId);
    if (hasWidget === wantWidget) continue;

    const next = wantWidget
      ? [{ widgetNamespace: "app", widgetId: WORKFLOWS_APP_ID }, ...sidebar]
      : sidebar.filter((w) => w.widgetId !== WORKFLOWS_APP_ID);

    await cma(`${base}/content_types/${contentTypeId}/editor_interface`, {
      method: "PUT",
      headers: { "X-Contentful-Version": String(editorInterface.sys.version) },
      body: JSON.stringify({ ...editorInterface, sidebar: next }),
    });
    wantWidget ? added++ : removed++;
  }
  return { added, removed };
}

async function findExistingWorkflowDefinition(): Promise<WorkflowDefinition | undefined> {
  const page = await cma<Collection<WorkflowDefinition>>(
    `/spaces/${spaceId}/environments/${environmentId}/workflow_definitions`
  );
  return page.items.find((item) => item.name === WORKFLOW_NAME);
}

async function main() {
  // Opt-out path: no app, no workflow — just clear the widget so no sidebar points at nothing.
  if (removeOnly) {
    const { removed } = await reconcileSidebars(new Set());
    console.log(`✓ Workflows widget removed from ${removed} content type sidebar(s)`);
    return;
  }

  // 1. Install the Workflows app (idempotent PUT — same pattern as setup-apps).
  await cma(
    `/spaces/${spaceId}/environments/${environmentId}/app_installations/${WORKFLOWS_APP_ID}`,
    {
      method: "PUT",
      headers: {
        "X-Contentful-Marketplace":
          "i-accept-end-user-license-agreement,i-accept-marketplace-terms-of-service,i-accept-privacy-policy",
      },
      body: JSON.stringify({ parameters: {} }),
    }
  );
  console.log("✓ Workflows app installed");

  // 2. Resolve scope: content types + step names.
  const contentTypeIds = await resolveContentTypeIds();
  const assigneeId = await getCurrentUserId();
  const existing = await findExistingWorkflowDefinition();
  const steps = buildSteps(assigneeId, existing?.steps);

  const payload = {
    name: WORKFLOW_NAME,
    description: "Review step before publishing.",
    steps,
    appliesTo: [
      {
        type: "Link" as const,
        linkType: "Entry" as const,
        validations: [{ linkContentType: contentTypeIds }],
      },
    ],
    flowType: "no_restriction" as const,
    startOnEntityCreation: false,
  };

  // 3. Create or update the "Content Review" workflow definition (idempotent).
  if (existing) {
    await cma(
      `/spaces/${spaceId}/environments/${environmentId}/workflow_definitions/${existing.sys.id}`,
      {
        method: "PUT",
        headers: { "X-Contentful-Version": String(existing.sys.version) },
        body: JSON.stringify(payload),
      }
    );
    console.log(`✓ "${WORKFLOW_NAME}" workflow updated`);
  } else {
    await cma(`/spaces/${spaceId}/environments/${environmentId}/workflow_definitions`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    console.log(`✓ "${WORKFLOW_NAME}" workflow created`);
  }

  // 4. Sidebar: widget on exactly the in-scope content types.
  const { added, removed } = await reconcileSidebars(new Set(contentTypeIds));
  console.log(`✓ Sidebar widget added to ${added}, removed from ${removed} content type(s)`);

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║               Content Workflow Setup Complete                  ║
╠════════════════════════════════════════════════════════════════╣
║ Steps: ${steps.map((s) => s.name).join(" → ")}
║ Applies to ${contentTypeIds.length} content type(s)
╚════════════════════════════════════════════════════════════════╝
`);
}

main().catch((error: Error) => {
  console.error("Content workflow setup failed:", error.message);
  process.exit(1);
});
