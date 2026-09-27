/**
 * Debug Component
 *
 * Displays raw Contentful entry data for debugging.
 * Used as a fallback when a content type has no dedicated component.
 * Only renders when draft mode is enabled.
 */
"use client";

import { useDraftMode } from "@/components/preview";
import type { ContentfulEntry } from "@/components/rendering";

// =============================================================================
// Helpers
// =============================================================================

/** JSON.stringify replacer that marks circular references instead of throwing. */
function circularSafeStringify(value: unknown): string {
  const seen = new WeakSet();
  return JSON.stringify(
    value,
    (_key, val) => {
      if (typeof val === "object" && val !== null) {
        if (seen.has(val)) return "[Circular]";
        seen.add(val);
      }
      return val;
    },
    2
  );
}

// =============================================================================
// Component
// =============================================================================

/**
 * Shows a red-bordered box with entry details and raw JSON data.
 * Makes it obvious this is development/debug content.
 * Hidden in production (only visible when draft mode is enabled).
 *
 * Note: Props are spread from Experience component, so `sys`, `fields`,
 * and `metadata` come as separate props (not wrapped in `data`).
 */
export function Debug(entry: ContentfulEntry) {
  const isDraftMode = useDraftMode();

  // Only show debug output in draft mode
  if (!isDraftMode) {
    return null;
  }

  const internalName = (entry.fields as { internalName?: string } | undefined)?.internalName;

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 1rem" }}>
      <div
        style={{
          marginBottom: "1rem",
          borderRadius: "0.25rem",
          border: "2px dashed #ef4444",
          background: "#fef2f2",
          padding: "1rem",
        }}
      >
        <p
          style={{
            fontSize: "0.75rem",
            fontWeight: 700,
            color: "#dc2626",
            textTransform: "uppercase",
          }}
        >
          Debug: {entry.sys?.contentType?.sys?.id ?? "unknown"}
        </p>
        {internalName && (
          <p style={{ marginTop: "0.25rem", fontSize: "0.875rem", color: "#991b1b" }}>
            <strong>Internal Name:</strong> {internalName}
          </p>
        )}
        <p style={{ marginTop: "0.25rem", fontSize: "0.875rem", color: "#991b1b" }}>
          See console for more details.
        </p>
        <details style={{ marginTop: "0.75rem" }}>
          <summary
            style={{ cursor: "pointer", fontSize: "0.875rem", fontWeight: 500, color: "#b91c1c" }}
          >
            Show raw data
          </summary>
          <pre
            style={{
              marginTop: "0.5rem",
              maxHeight: "24rem",
              overflow: "auto",
              borderRadius: "0.25rem",
              background: "#fee2e2",
              padding: "0.75rem",
              fontSize: "0.75rem",
              color: "#7f1d1d",
            }}
          >
            {circularSafeStringify(entry)}
          </pre>
        </details>
      </div>
    </div>
  );
}
