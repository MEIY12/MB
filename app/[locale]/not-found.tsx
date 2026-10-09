/**
 * Not Found Page
 *
 * Displayed when a user navigates to a route that doesn't exist.
 * This is a Next.js special file that handles 404 errors.
 *
 * Fetches the 404 system page from Global Settings and renders it.
 * Falls back to a simple message if no system page is configured.
 *
 * Route: Any non-matching route
 */
"use client";

import { useGlobalSettings } from "@/components/global-settings";
import { ComponentResolver } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";

// =============================================================================
// Page Component
// =============================================================================

export default function NotFound() {
  const { settings } = useGlobalSettings();

  // Find the 404 page from systemPages (look for slug "404" or similar)
  const systemPages = settings?.fields?.systemPages;
  const notFoundPage = systemPages?.find((page) => {
    // Check if entry is resolved (has fields) vs unresolved link
    if (!("fields" in page)) return false;
    return page.fields?.slug === "404" || page.fields?.slug === "not-found";
  });

  // If a 404 system page is configured, render it
  if (notFoundPage) {
    return <ComponentResolver data={notFoundPage} layoutType="page" />;
  }

  // Fallback UI when no system page is configured
  return (
    <div className="container py-12 text-center">
      <h2 className="mb-4 text-2xl font-bold">Not Found</h2>
      <p className="text-muted-foreground mb-6">Could not find the requested resource.</p>
      <Button asChild>
        <Link href="/">Return Home</Link>
      </Button>
    </div>
  );
}
