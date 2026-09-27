/**
 * Disable Draft Mode API
 *
 * Disables Next.js draft mode and returns the user to viewing published content.
 * Called by the PreviewBar component's "Exit Draft Mode" button.
 *
 * Route: GET /api/disable-draft
 */
import { draftMode } from "next/headers";

// =============================================================================
// Route Handler
// =============================================================================

export async function GET() {
  // 1. Disable draft mode
  (await draftMode()).disable();

  // 2. Confirm to the client
  return new Response("Draft mode is disabled");
}
