/**
 * Preview Bar Component
 *
 * A banner shown when preview/draft mode is enabled.
 * Provides a button to exit and return to published content.
 */

"use client";

// =============================================================================
// Component
// =============================================================================

/**
 * Displays a warning banner at the top of the page when viewing draft content.
 * Includes an "Exit Draft Mode" button that calls the disable-draft API.
 */
export function PreviewBar() {
  const handleExitPreview = async () => {
    const response = await fetch("/api/disable-draft");
    if (response.ok) {
      window.location.reload();
    }
  };

  return (
    <div style={{ zIndex: 50, width: "100%", background: "#fef3c7" }}>
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0.5rem 1rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flex: 1, justifyContent: "center" }}>
            <span style={{ fontSize: "0.875rem", fontWeight: 700, color: "#78350f" }}>
              🚧 Viewing Draft Content 🚧
            </span>
          </div>
          <button
            onClick={handleExitPreview}
            style={{
              cursor: "pointer",
              borderRadius: "0.25rem",
              background: "#d97706",
              padding: "0.25rem 0.75rem",
              fontSize: "0.875rem",
              color: "#fff",
              border: "none",
            }}
          >
            Exit Draft Mode
          </button>
        </div>
      </div>
    </div>
  );
}
