/**
 * Contentful Data Layer Types
 *
 * Hand-written TypeScript types for working with Contentful entries in the
 * data layer (queries, utils, API routes). These wrap the Contentful SDK —
 * they are NOT generated from the content model.
 *
 * Generated per-content-type skeleton types live in `types/contentful/` and
 * are produced by `bun run generate:types` (cf-content-types-generator).
 *
 * Rendering-specific helpers (`TypedEntry`, `WithClassName`) stay in
 * `components/rendering/types.ts` and re-export the shared types below.
 */
import type { Entry, EntrySkeletonType, UnresolvedLink } from "contentful";

export type IconWeight = "thin" | "light" | "regular" | "bold" | "fill" | "duotone";

// =============================================================================
// Entry Types
// =============================================================================

/**
 * A generic Contentful entry for use in queries, utils, and the rendering system.
 */
export type ContentfulEntry = Entry<EntrySkeletonType, undefined, string>;

/**
 * Input accepted by ComponentResolver: a resolved entry or an unresolved link
 * (reference not included in the API response).
 */
export type ComponentResolverInput = ContentfulEntry | UnresolvedLink<"Entry">;

// =============================================================================
// CMS Field Shapes
// =============================================================================

/**
 * Icon configuration stored in Contentful (Phosphor Icons app).
 * Shared by nav helpers and UI components — defined here so `lib/` never
 * imports from `components/ui`.
 */
export interface IconData {
  /** Lowercase icon name for reference (e.g., "gear") */
  name: string;
  /** Pascal case React component name (e.g., "Gear") */
  componentName: string;
  /** Icon weight/style */
  weight?: IconWeight;
  /** Position relative to adjacent text (used in nav context) */
  position?: "start" | "end";
}

// =============================================================================
// Type Guards
// =============================================================================

/**
 * Checks if a value is a resolved Contentful entry (not an unresolved link).
 *
 * Resolved entries have `sys.id`, `sys.contentType`, and `fields`.
 * Unresolved links only have a link-shaped `sys` object and no `fields`.
 */
export function isContentfulEntry(obj: unknown): obj is ContentfulEntry {
  if (!obj || typeof obj !== "object") return false;
  const entry = obj as Record<string, unknown>;
  return (
    entry.sys !== null &&
    typeof entry.sys === "object" &&
    "id" in (entry.sys as object) &&
    "contentType" in (entry.sys as object) &&
    entry.fields !== undefined
  );
}
