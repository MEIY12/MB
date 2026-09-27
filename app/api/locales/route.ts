/**
 * Locales API Route
 *
 * Returns the available locales from Contentful.
 * Acts as a proxy because middleware runs in Edge Runtime,
 * which doesn't support the Contentful SDK directly.
 *
 * Route: GET /api/locales
 */
import { NextResponse } from "next/server";

// Import directly — the `@/lib/contentful` barrel re-exports ContentSlugPage (React UI).
import { getLocales } from "@/lib/contentful/queries";

// =============================================================================
// Route Handler
// =============================================================================

export async function GET() {
  // 1. Fetch locale codes from Contentful
  try {
    const locales = await getLocales();

    // 2. Return JSON array for middleware
    return NextResponse.json(locales);
  } catch (error) {
    console.error("Error fetching locales:", error);
    return NextResponse.json({ error: "Failed to fetch locales" }, { status: 500 });
  }
}
