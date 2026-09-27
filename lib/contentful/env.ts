/**
 * Contentful Environment Variables
 *
 * Reads and validates Contentful credentials from process.env.
 * Variable names match `.env.example` and README.
 *
 * Used by `getClient()` in client.ts before every SDK request.
 */

/** Thrown when required Contentful env vars are missing at client creation. */
export class ContentfulEnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentfulEnvError";
  }
}

/** Contentful space ID from env (empty string if unset). */
export function getSpaceId(): string {
  return process.env.CONTENTFUL_SPACE_ID ?? "";
}

/** Environment ID (usually `master`). */
export function getEnvironment(): string {
  return process.env.CONTENTFUL_ENVIRONMENT_ID ?? "master";
}

/** CDA token for published content. */
export function getDeliveryToken(): string {
  return process.env.CONTENTFUL_DELIVERY_API_TOKEN ?? "";
}

/** CPA token for draft content. */
export function getPreviewToken(): string {
  return process.env.CONTENTFUL_PREVIEW_API_TOKEN ?? "";
}

/**
 * Validates required Contentful env vars before creating a client.
 *
 * @throws {ContentfulEnvError} When required vars are missing
 */
export function assertContentfulEnv(preview: boolean): void {
  const missing: string[] = [];

  if (!getSpaceId()) {
    missing.push("CONTENTFUL_SPACE_ID");
  }

  if (!getDeliveryToken()) {
    missing.push("CONTENTFUL_DELIVERY_API_TOKEN");
  }

  if (preview && !getPreviewToken()) {
    missing.push("CONTENTFUL_PREVIEW_API_TOKEN");
  }

  if (missing.length > 0) {
    throw new ContentfulEnvError(`Missing Contentful environment variables: ${missing.join(", ")}`);
  }
}
