/**
 * Query Errors
 *
 * Shared error handling for Contentful query functions.
 * Published mode rethrows so routes return 500 on API failures.
 * Preview mode logs and returns safe fallbacks so editors can still browse.
 */

/**
 * Handles a Contentful query error based on preview mode.
 *
 * @param error - Caught error from SDK or network
 * @param preview - Whether draft/preview mode is active
 * @param context - Short description for logs (e.g. query name + params)
 * @param fallback - Value to return in preview mode
 * @throws Re-throws `error` in published mode
 */
export function handleQueryError<T>(
  error: unknown,
  preview: boolean,
  context: string,
  fallback: T
): T {
  if (preview) {
    console.error(`[Contentful Preview] ${context}:`, error);
    return fallback;
  }

  throw error;
}
