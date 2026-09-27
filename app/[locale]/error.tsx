/**
 * Error Boundary Component
 *
 * Catches and displays errors that occur in locale routes.
 * Provides a reset button to attempt recovery.
 *
 * Scope: /[locale]/* (Next.js error.tsx convention)
 */
"use client";

import { Button } from "@/components/ui/button";

// =============================================================================
// Types
// =============================================================================

interface ErrorProps {
  /** The error that was thrown */
  error: Error & { digest?: string };
  /** Function to reset the error boundary and retry */
  reset: () => void;
}

// =============================================================================
// Component
// =============================================================================

/**
 * Error boundary for locale routes.
 *
 * Displays a user-friendly error message and provides a button to retry
 * the failed operation. The error is logged to help with debugging.
 */
export default function Error({ error, reset }: ErrorProps) {
  // Log the error for debugging (visible in browser console)
  console.error("Page error:", error);
  // @TODO: need to get 404 page from settings

  return (
    <div className="container py-12 text-center">
      <h2 className="mb-4 text-2xl font-bold">Something went wrong</h2>
      <p className="text-muted-foreground mb-6">
        We encountered an error while loading this page. Please try again.
      </p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
