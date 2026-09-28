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

/** Contentful organization ID from env (empty string if unset). */
export function getOrgId(): string {
  return process.env.CONTENTFUL_ORG_ID ?? "";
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

/** Optimization SDK space identifier (Organization settings → Optimization → SDK keys → Client ID). */
export function getP13nClientId(): string {
  return process.env.CONTENTFUL_P13N_CLIENT_ID ?? "";
}

/** Optimization SDK environment slug (aka data bucket). */
export function getP13nEnvironmentId(): string {
  return process.env.CONTENTFUL_P13N_ENVIRONMENT_ID ?? "";
}

/** Whether the Contentful Optimization SDK should be active. */
export function isP13nEnabled(): boolean {
  return (
    process.env.ENABLE_CONTENTFUL_P13N === "true" &&
    getP13nClientId() !== "" &&
    getP13nEnvironmentId() !== ""
  );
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
