/**
 * Contentful Client
 *
 * Creates Contentful SDK clients for published (CDA) and draft (CPA) content.
 * Validates env vars and resolves links with `.withoutUnresolvableLinks`.
 *
 * Content Source Maps are OFF for every client: they break personalization.
 * Inspector mode is wired manually instead — see `usePreviewProps` in
 * `components/preview/use-preview-props.ts`. Re-enable
 * `includeContentSourceMaps` here when both are supported together.
 */
import { parseTimelinePreviewToken } from "@contentful/timeline-preview";
import { ContentfulClientApi, CreateClientParams, createClient } from "contentful";

import {
  assertContentfulEnv,
  getDeliveryToken,
  getEnvironment,
  getPreviewToken,
  getSpaceId,
} from "./env";

// =============================================================================
// Client Factory
// =============================================================================

let deliveryClient: ContentfulClientApi<"WITHOUT_UNRESOLVABLE_LINKS"> | null = null;
let previewClient: ContentfulClientApi<"WITHOUT_UNRESOLVABLE_LINKS"> | null = null;

function createConfiguredClient(
  preview: boolean
): ContentfulClientApi<"WITHOUT_UNRESOLVABLE_LINKS"> {
  assertContentfulEnv(preview);

  const clientConfig: CreateClientParams = {
    space: getSpaceId(),
    accessToken: getDeliveryToken(),
    environment: getEnvironment(),
    host: "cdn.contentful.com",
    includeContentSourceMaps: false,
  };

  if (preview) {
    clientConfig.accessToken = getPreviewToken();
    clientConfig.host = "preview.contentful.com";
    clientConfig.includeContentSourceMaps = false;
  }

  return createClient(clientConfig).withoutUnresolvableLinks;
}

/**
 * Builds a one-off Preview API client scoped to a Timeline preview token
 * (a scheduled Contentful Release). Always uses the Preview API — a Release's
 * scheduled content is inherently unpublished, regardless of `preview`.
 *
 * Returns null when the token fails to parse, so callers can fall back to the
 * normal cached client.
 *
 * // ponytail: bypasses the getClient() singleton cache — the token is
 * // per-request, so it can't be memoized the way host/accessToken are.
 */
function createTimelineClient(
  timeline: string
): ContentfulClientApi<"WITHOUT_UNRESOLVABLE_LINKS"> | null {
  let releaseId: string | undefined;
  let timestamp: string | undefined;
  try {
    ({ releaseId, timestamp } = parseTimelinePreviewToken(timeline));
  } catch {
    return null;
  }
  if (!releaseId && !timestamp) return null;

  assertContentfulEnv(true);

  const timelinePreview =
    releaseId && timestamp
      ? { release: { lte: releaseId }, timestamp: { lte: timestamp } }
      : releaseId
        ? { release: { lte: releaseId } }
        : { timestamp: { lte: timestamp! } };

  return createClient({
    space: getSpaceId(),
    accessToken: getPreviewToken(),
    environment: getEnvironment(),
    host: "preview.contentful.com",
    includeContentSourceMaps: false,
    timelinePreview,
  }).withoutUnresolvableLinks;
}

/**
 * Returns a Contentful client for the given mode, optionally scoped to a
 * Timeline preview token.
 *
 * @param preview - Whether to use the Preview API (for draft content)
 * @param timeline - Optional Contentful Timeline preview token (see `lib/contentful/timeline.ts`)
 */
export function getClient(
  preview: boolean = false,
  timeline?: string
): ContentfulClientApi<"WITHOUT_UNRESOLVABLE_LINKS"> {
  if (timeline) {
    const timelineClient = createTimelineClient(timeline);
    if (timelineClient) return timelineClient;
  }

  if (preview) return (previewClient ??= createConfiguredClient(true));
  return (deliveryClient ??= createConfiguredClient(false));
}
