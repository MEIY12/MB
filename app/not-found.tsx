/**
 * Not Found Page
 *
 * Displayed when a user navigates to a route that doesn't exist.
 * This is a Next.js special file that handles 404 errors.
 *
 * Route: Any non-matching route
 */
import { Link } from "@/components/ui/link";

// =============================================================================
// Page Component
// =============================================================================

export default function NotFound() {
  return (
    <div>
      <h2>Not Found</h2>
      <p>Could not find requested resource</p>
      <Link href="/">Return Home</Link>
    </div>
  );
}
