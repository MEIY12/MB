/**
 * Contentful Client
 *
 * Creates Contentful SDK clients for published (CDA) and draft (CPA) content.
 * Validates env vars, resolves links with `.withoutUnresolvableLinks`, and
 * enables Content Source Maps in preview mode for inspector mode.
 */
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
    clientConfig.includeContentSourceMaps = true;
  }

  return createClient(clientConfig).withoutUnresolvableLinks;
}

/**
 * Returns a singleton Contentful client per mode (CDA vs CPA).
 *
 * @param preview - Whether to use the Preview API (for draft content)
 */
export function getClient(
  preview: boolean = false
): ContentfulClientApi<"WITHOUT_UNRESOLVABLE_LINKS"> {
  if (preview) return (previewClient ??= createConfiguredClient(true));
  return (deliveryClient ??= createConfiguredClient(false));
}
