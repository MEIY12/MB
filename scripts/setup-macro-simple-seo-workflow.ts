/**
 * Provisions the Macro demo "Simple Workflow" + SEO metadata AI action + automation.
 *
 * Flow (matches Contentful UI template):
 *   In Progress → Generate SEO → Ready for Review → Needs Updates → Approved for Publishing
 *
 * When an entry is saved on **Generate SEO** (Workflow.save + stepId constraint), automation
 * `Simple Workflow – Generate SEO metadata`:
 *   1. Loads the page entry
 *   2. Invokes AI action **Generate SEO metadata**
 *   3. Creates a `seo` entry, writes AI output to ogDescription + page title to ogTitle
 *   4. Links it on the page `seoMetadata` field
 *   5. Advances the workflow to **Ready for Review**
 *
 *   bun run scripts/setup-macro-simple-seo-workflow.ts
 */
import { getEnvironment, getSpaceId } from "../lib/contentful/env";

const WORKFLOWS_APP_ID = "IzXGEKn1YcF831Z2r6TtN";
const WORKFLOW_NAME = "Simple Workflow";
const AUTOMATION_NAME = "Simple Workflow – Generate SEO metadata";
const AI_ACTION_NAME = "Generate SEO metadata";
const LOCALE = "en-US";

const STEP_NAMES = [
  "In Progress",
  "Generate SEO",
  "Ready for Review",
  "Needs Updates",
  "Approved for Publishing",
] as const;

const spaceId = getSpaceId();
const environmentId = getEnvironment();
const token = process.env.CONTENTFUL_MANAGEMENT_API_TOKEN;
if (!token) throw new Error("Missing CONTENTFUL_MANAGEMENT_API_TOKEN");

const envBase = `https://api.contentful.com/spaces/${spaceId}/environments/${environmentId}`;
const spaceBase = `https://api.contentful.com/spaces/${spaceId}`;

async function cma<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/vnd.contentful.management.v1+json",
      ...init?.headers,
    },
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${init?.method ?? "GET"} ${url} → ${response.status} ${text}`);
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

type Collection<T> = { items: T[] };
type WorkflowDefinition = {
  sys: { id: string; version: number };
  name: string;
  description?: string;
  steps: Array<{ id: string; name: string; annotations?: string[]; actions?: unknown[] }>;
  appliesTo?: unknown[];
  flowType?: string;
  startOnEntityCreation?: boolean;
};
type AutomationDefinition = { sys: { id: string; version: number }; name: string };

async function getCurrentUserId(): Promise<string> {
  const me = await cma<{ sys: { id: string } }>("https://api.contentful.com/users/me");
  return me.sys.id;
}

async function installWorkflowsApp(): Promise<void> {
  await cma(`${envBase}/app_installations/${WORKFLOWS_APP_ID}`, {
    method: "PUT",
    headers: {
      "X-Contentful-Marketplace":
        "i-accept-end-user-license-agreement,i-accept-marketplace-terms-of-service,i-accept-privacy-policy",
    },
    body: JSON.stringify({ parameters: {} }),
  });
}

async function ensureWorkflowsSidebar(): Promise<void> {
  const editor = await cma<{ sys: { version: number }; sidebar?: { widgetId: string }[] }>(
    `${envBase}/content_types/uniquePage/editor_interface`
  );
  if (!editor.sidebar?.some((w) => w.widgetId === WORKFLOWS_APP_ID)) {
    await cma(`${envBase}/content_types/uniquePage/editor_interface`, {
      method: "PUT",
      headers: { "X-Contentful-Version": String(editor.sys.version) },
      body: JSON.stringify({
        ...editor,
        sidebar: [
          { widgetNamespace: "app", widgetId: WORKFLOWS_APP_ID },
          ...(editor.sidebar ?? []),
        ],
      }),
    });
  }
}

async function findAiActionByName(
  name: string
): Promise<{ sys: { id: string; version: number } } | null> {
  const page = await cma<Collection<{ sys: { id: string; version: number }; name: string }>>(
    `${spaceBase}/ai/actions?limit=100`
  );
  return page.items.find((a) => a.name === name) ?? null;
}

async function ensureAiAction(): Promise<string> {
  const payload = {
    name: AI_ACTION_NAME,
    description:
      "Generate ogTitle and ogDescription for a page from its title and teaser (used by Simple Workflow automation).",
    configuration: {
      modelType: "gpt-4o-mini",
      modelTemperature: 0.3,
      scope: "Entry",
      outputType: "Suggestion",
    },
    instruction: {
      variables: [
        {
          id: "page",
          name: "Page",
          type: "Reference",
          configuration: { allowedEntities: ["Entry"] },
        },
      ],
      template: `You are an SEO expert for Banco Macro (Spanish, Argentina).

Using the page entry fields in {{page}}, write:
1) ogTitle (max 60 characters)
2) ogDescription (max 155 characters)

Return plain text only: line 1 = ogTitle, line 2 = ogDescription.`,
    },
    testCases: [],
  };

  let action = await findAiActionByName(AI_ACTION_NAME);
  if (!action) {
    action = await cma<{ sys: { id: string; version: number } }>(`${spaceBase}/ai/actions`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } else {
    const full = await cma<{ sys: { id: string; version: number } }>(
      `${spaceBase}/ai/actions/${action.sys.id}`
    );
    action = await cma(`${spaceBase}/ai/actions/${full.sys.id}`, {
      method: "PUT",
      headers: { "X-Contentful-Version": String(full.sys.version) },
      body: JSON.stringify(payload),
    });
  }

  if (!action) {
    throw new Error(`Failed to create or update AI action "${AI_ACTION_NAME}"`);
  }

  await cma(`${spaceBase}/ai/actions/${action.sys.id}/published`, {
    method: "PUT",
    headers: { "X-Contentful-Version": String(action.sys.version) },
  });

  const published = await cma<{ sys: { id: string } }>(
    `${spaceBase}/ai/actions/${action.sys.id}?status=published`
  );
  return published.sys.id;
}

async function findWorkflow(): Promise<WorkflowDefinition | undefined> {
  const page = await cma<Collection<WorkflowDefinition>>(
    `${envBase}/workflow_definitions?limit=100`
  );
  return page.items.find((w) => w.name === WORKFLOW_NAME);
}

async function ensureWorkflow(assigneeId: string): Promise<WorkflowDefinition> {
  const existing = await findWorkflow();
  const existingByName = new Map(existing?.steps.map((s) => [s.name, s.id]));

  const steps = STEP_NAMES.map((name, index) => {
    const base = {
      ...(existingByName.get(name) && { id: existingByName.get(name) }),
      name,
      annotations: [`cf-color-${(index % 6) + 1}`],
    };
    if (name === "Ready for Review") {
      return {
        ...base,
        actions: [
          {
            type: "task",
            configuration: {
              assignee: { sys: { type: "Link", linkType: "User", id: assigneeId } },
              body: "Review SEO metadata before publishing.",
            },
          },
        ],
      };
    }
    if (name === "Generate SEO") {
      return {
        ...base,
        description:
          "Saving this step runs the “Generate SEO metadata” automation (AI + seoMetadata link).",
        actions: [],
      };
    }
    return base;
  });

  const appliesTo = [
    {
      type: "Link" as const,
      linkType: "Entry" as const,
      validations: [{ linkContentType: ["uniquePage", "blogPost", "contentHub"] }],
    },
  ];

  const body = {
    name: WORKFLOW_NAME,
    description: "Macro demo: manual start, linear steps, SEO automation on Generate SEO.",
    steps,
    appliesTo,
    flowType: "strict_neighbor" as const,
    startOnEntityCreation: false,
  };

  if (existing) {
    return cma(`${envBase}/workflow_definitions/${existing.sys.id}`, {
      method: "PUT",
      headers: { "X-Contentful-Version": String(existing.sys.version) },
      body: JSON.stringify(body),
    });
  }

  return cma(`${envBase}/workflow_definitions`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function buildAutomationBody(workflow: WorkflowDefinition, aiActionId: string) {
  const generateStep = workflow.steps.find((s) => s.name === "Generate SEO");
  const readyStep = workflow.steps.find((s) => s.name === "Ready for Review");
  if (!generateStep || !readyStep) {
    throw new Error("Workflow missing Generate SEO or Ready for Review step");
  }

  return {
    name: AUTOMATION_NAME,
    description:
      "On Generate SEO: invoke Generate SEO metadata AI action, create/link seo entry on seoMetadata, advance workflow.",
    status: "published" as const,
    triggers: [
      {
        type: "event" as const,
        topic: "Workflow.save" as const,
        constraints: {
          stepId: generateStep.id,
          "workflowDefinition.sys.id": workflow.sys.id,
        },
      },
    ],
    steps: [
      {
        id: "get-page",
        name: "Get page entry",
        type: "action" as const,
        nextStepId: "invoke-seo-ai",
        action: {
          type: "cma.entry.get",
          parameters: { entryId: "$trigger.entity.sys.id" },
        },
      },
      {
        id: "invoke-seo-ai",
        name: "Generate SEO metadata",
        type: "action" as const,
        nextStepId: "create-seo",
        action: {
          type: "cma.aiAction.invoke",
          parameters: {
            aiActionId,
            payload: {
              outputFormat: "PlainText",
              variables: [
                {
                  id: "page",
                  value: {
                    sys: {
                      type: "Link",
                      linkType: "Entry",
                      id: "$trigger.entity.sys.id",
                      entityPaths: [`/fields/title/${LOCALE}`, `/fields/teaser/${LOCALE}`],
                    },
                  },
                },
              ],
            },
          },
        },
      },
      {
        id: "create-seo",
        name: "Create SEO entry",
        type: "action" as const,
        nextStepId: "patch-seo-fields",
        action: {
          type: "cma.entry.create",
          parameters: {
            contentTypeId: "seo",
            fields: {
              internalName: { [LOCALE]: "SEO – $trigger.entity.sys.id" },
            },
          },
        },
      },
      {
        id: "patch-seo-fields",
        name: "Write SEO fields",
        type: "action" as const,
        nextStepId: "link-seo-on-page",
        action: {
          type: "cma.entry.patch",
          parameters: {
            entryId: "$steps.create-seo.sys.id",
            payload: [
              {
                op: "add",
                path: `/fields/ogTitle/${LOCALE}`,
                value: `$steps.get-page.fields.title.${LOCALE}`,
              },
              {
                op: "add",
                path: `/fields/ogDescription/${LOCALE}`,
                value: "$steps.invoke-seo-ai.result.content",
              },
            ],
          },
        },
      },
      {
        id: "link-seo-on-page",
        name: "Link seoMetadata on page",
        type: "action" as const,
        nextStepId: "advance-workflow",
        action: {
          type: "cma.entry.patch",
          parameters: {
            entryId: "$trigger.entity.sys.id",
            payload: [
              {
                op: "add",
                path: `/fields/seoMetadata/${LOCALE}`,
                value: {
                  sys: { type: "Link", linkType: "Entry", id: "$steps.create-seo.sys.id" },
                },
              },
            ],
          },
        },
      },
      {
        id: "advance-workflow",
        name: "Move to Ready for Review",
        type: "action" as const,
        nextStepId: null,
        action: {
          type: "cma.workflow.update",
          parameters: {
            workflowId: "$trigger.sys.id",
            payload: { stepId: readyStep.id },
          },
        },
      },
    ],
  };
}

async function findAutomation(): Promise<AutomationDefinition | undefined> {
  const page = await cma<Collection<AutomationDefinition>>(
    `${envBase}/automation_definitions?limit=100`
  );
  return page.items.find((a) => a.name === AUTOMATION_NAME);
}

async function ensureAutomation(workflow: WorkflowDefinition, aiActionId: string): Promise<void> {
  const body = buildAutomationBody(workflow, aiActionId);
  const existing = await findAutomation();
  if (existing) {
    await cma(`${envBase}/automation_definitions/${existing.sys.id}`, {
      method: "PUT",
      headers: { "X-Contentful-Version": String(existing.sys.version) },
      body: JSON.stringify(body),
    });
    return;
  }
  await cma(`${envBase}/automation_definitions`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

async function main() {
  await installWorkflowsApp();
  await ensureWorkflowsSidebar();

  const assigneeId = await getCurrentUserId();
  const aiActionId = await ensureAiAction();
  const workflow = await ensureWorkflow(assigneeId);
  await ensureAutomation(workflow, aiActionId);

  const generateStep = workflow.steps.find((s) => s.name === "Generate SEO");

  console.log(`
✓ Simple Workflow + SEO automation restored (pre–2:45am screenshot layout)

  Workflow: ${WORKFLOW_NAME} (${workflow.sys.id})
  Generate SEO step id (trigger): ${generateStep?.id}
  AI action: ${AI_ACTION_NAME} (${aiActionId})
  Automation: ${AUTOMATION_NAME}

To test:
  1. Open a uniquePage with title + teaser filled in.
  2. Workflows → start **Simple Workflow** → move to **Generate SEO** and confirm/save the step.
  3. Check **SEO metadata** and **AI & Automations → Automations** run history.

If you already sat on Generate SEO before this update, go back to **In Progress**, save, then advance to **Generate SEO** again.
`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
