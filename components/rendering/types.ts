/**
 * Rendering System Types
 *
 * Rendering-specific type helpers for components. Generic Contentful entry
 * types and the canonical type guard live in `lib/contentful/types.ts`
 * (hand-written, shared with the data layer). Per-content-type skeleton
 * types are generated in `types/contentful/`.
 */
import type { Entry, EntrySkeletonType } from "contentful";

export type { ComponentResolverInput, ContentfulEntry, IconData } from "@/lib/contentful/types";
export { isContentfulEntry } from "@/lib/contentful/types";

// =============================================================================
// Component Props Helpers
// =============================================================================

/**
 * Strongly-typed Contentful entry props for a specific content type.
 *
 * Skeleton types come from generated types in `types/contentful/`.
 *
 * @example
 * ```tsx
 * import type { TypeUniquePageSkeleton } from "@/types/contentful";
 * import type { TypedEntry } from "@/components/rendering";
 *
 * export function UniquePage({ fields }: TypedEntry<TypeUniquePageSkeleton>) {
 *   return <div>{fields.internalName}</div>;
 * }
 * ```
 */
export type TypedEntry<T extends EntrySkeletonType> = Entry<T, undefined, string>;

/**
 * Adds className prop to any component props type.
 * Use for components rendered via ComponentResolver that should accept className.
 *
 * @example
 * ```tsx
 * type MyComponentProps = WithClassName<TypedEntry<TypeMyComponentSkeleton>>;
 *
 * export function MyComponent({ fields, className }: MyComponentProps) {
 *   return <div className={["base-styles", className].filter(Boolean).join(" ")}>{fields.title}</div>;
 * }
 * ```
 */
export type WithClassName<T> = T & { className?: string };
