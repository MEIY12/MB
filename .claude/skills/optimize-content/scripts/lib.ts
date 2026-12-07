/**
 * optimize-content — shared helpers
 *
 * Thin CMA (Contentful Management API) wrapper plus the pure functions that
 * both apply-plan.ts and audit-experience.ts rely on, so the "what does a
 * correct experience look like" logic lives in exactly one place.
 *
 * Reads CONTENTFUL_SPACE_ID / CONTENTFUL_ENVIRONMENT_ID / CONTENTFUL_MANAGEMENT_API_TOKEN
 * from .env (bun loads it automatically). Uses built-in fetch — no dependencies.
 */
import { randomBytes } from "node:crypto";

import { getEnvironment, getSpaceId } from "../../../../lib/contentful/env";

// =============================================================================
// Types
// =============================================================================

export type Link = { sys: { type: "Link"; linkType: "Entry"; id: string } };
export type CmaEntry = {
  sys: {
    id: string;
    version: number;
    publishedVersion?: number;
    contentType: { sys: { id: string } };
  };
  fields: Record<string, Record<string, unknown>>;
};
export type Target = { spaceId: string; environmentId: string; locale: string };

// =============================================================================
// CMA client
// =============================================================================

const CMA_BASE = "https://api.contentful.com";
const token = process.env.CONTENTFUL_MANAGEMENT_API_TOKEN;

/** Parses `--flag value` / `--flag` from argv. */
export function flag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return undefined;
  const next = process.argv[i + 1];
  return next && !next.startsWith("--") ? next : "true";
}

export function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

/** Resolves space/environment (overridable with --space / --env) and the default locale. */
export async function resolveTarget(): Promise<Target> {
  const spaceId = flag("space") ?? getSpaceId();
  const environmentId = flag("env") ?? getEnvironment();
  if (!spaceId || !token) {
    fail("Set CONTENTFUL_SPACE_ID and CONTENTFUL_MANAGEMENT_API_TOKEN in .env");
  }
  const locales = await cma<{ items: { code: string; default: boolean }[] }>(
    { spaceId, environmentId, locale: "" },
    "/locales"
  );
  const locale = locales.items.find((l) => l.default)?.code ?? "en-US";
  return { spaceId, environmentId, locale };
}

/** One CMA call. Throws with the response body on any non-2xx so failures are never silent. */
export async function cma<T = unknown>(
  t: Target,
  path: string,
  init: RequestInit & { contentType?: string; version?: number } = {}
): Promise<T> {
  const { contentType, version, ...rest } = init;
  const request = () =>
    fetch(`${CMA_BASE}/spaces/${t.spaceId}/environments/${t.environmentId}${path}`, {
      ...rest,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/vnd.contentful.management.v1+json",
        ...(contentType ? { "X-Contentful-Content-Type": contentType } : {}),
        ...(version !== undefined ? { "X-Contentful-Version": String(version) } : {}),
      },
    });
  // 429 = rate limited: wait (Contentful sends the seconds in X-Contentful-RateLimit-Reset) and retry.
  let response = await request();
  for (let attempt = 0; response.status === 429 && attempt < 5; attempt++) {
    const wait = Number(response.headers.get("X-Contentful-RateLimit-Reset")) || 1 + attempt;
    await new Promise((r) => setTimeout(r, wait * 1000));
    response = await request();
  }
  if (!response.ok) {
    throw new Error(
      `${rest.method ?? "GET"} ${path} → ${response.status}: ${await response.text()}`
    );
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

export const getEntry = (t: Target, id: string) => cma<CmaEntry>(t, `/entries/${id}`);

/** Like getEntry but returns null on 404 (used by the audit to report "missing" instead of crashing). */
export async function findEntry(t: Target, id: string): Promise<CmaEntry | null> {
  try {
    return await getEntry(t, id);
  } catch (e) {
    if (String(e).includes("→ 404")) return null;
    throw e;
  }
}

// =============================================================================
// Pure helpers
// =============================================================================

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** 22-char alphanumeric ID, same style Contentful generates. */
export function newId(): string {
  return Array.from(randomBytes(22), (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export const link = (id: string): Link => ({ sys: { type: "Link", linkType: "Entry", id } });

/** Wraps plain `{field: value}` into `{field: {locale: value}}`. */
export function localize(fields: Record<string, unknown>, locale: string) {
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { [locale]: v }]));
}

/** Reads a field's value in the target locale. */
export const val = <T = unknown>(e: CmaEntry, field: string, locale: string) =>
  e.fields[field]?.[locale] as T | undefined;

export const isPublished = (e: CmaEntry) =>
  e.sys.publishedVersion !== undefined && e.sys.version === e.sys.publishedVersion + 1;

/**
 * `nt_config` for the two supported experience types. Shapes copied from
 * wizard-made entries (see references/). Single component, EntryReplacement only.
 *
 * personalization: distribution [0,1] → 0% baseline, 100% variant, audience-gated.
 * experiment:      even split across baseline + variants.
 */
export function buildConfig(
  type: "nt_personalization" | "nt_experiment",
  baselineId: string,
  variantIds: string[],
  traffic = 1
) {
  const components = [
    {
      type: "EntryReplacement",
      baseline: { id: baselineId },
      variants: variantIds.map((id) => ({ id, hidden: false })),
    },
  ];
  if (type === "nt_personalization") {
    return { distribution: [0, 1], traffic: 1, components };
  }
  const share = 1 / (variantIds.length + 1);
  return {
    distribution: Array.from({ length: variantIds.length + 1 }, () => share),
    traffic,
    components,
    distributionType: "even-split",
  };
}
