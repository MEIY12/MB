/**
 * Preview Panel Hotkeys
 *
 * Keyboard shortcuts for the Optimization preview panel, ported from the
 * equivalent Ninetailed-era hotkeys in `colorful-demo-2.0`
 * (`src/design-system/settings-menu/settings-menu.tsx`):
 *
 * - Cmd/Ctrl+Shift+Alt+P — toggle the preview panel's drawer open/closed
 * - Cmd/Ctrl+Shift+Alt+R — reset the visitor profile (identity + traits)
 *
 * The modifier combination matches the old implementation's "developer
 * tools convention," chosen there to avoid colliding with built-in browser
 * shortcuts. `event.code` (not `event.key`) is used so the shortcut is tied
 * to physical key position, not the active keyboard layout.
 */

"use client";

import { useOptimizationActions } from "@contentful/optimization-react-web";
import { useEffect } from "react";

import { useIsP13nEnabled } from "./optimization-provider";

// =============================================================================
// Constants
// =============================================================================

/**
 * Custom element tag for the Optimization preview panel. Not part of the
 * package's public exports — confirmed by inspecting the rendered DOM (the
 * panel's `attachOptimizationPreviewPanel` creates exactly one element with
 * this tag via `document.createElement`).
 *
 * The panel's `ctfl-opt-preview-panel-drawer-toggle` custom event (also
 * reverse-engineered from the compiled bundle) looked like the "public" way
 * to open/close the drawer from outside, since the panel's own toggle button
 * dispatches it on click — but testing showed it only feeds a separate SDK
 * observable and does *not* toggle the panel's own `data-open` state. The
 * only mechanism confirmed to work is clicking the panel's real toggle
 * button, which lives in its (open-mode) shadow DOM.
 */
const PANEL_TAG = "ctfl-opt-preview-panel";
const PANEL_TOGGLE_BUTTON_SELECTOR = ".toggle-drawer";

// =============================================================================
// Component
// =============================================================================

/**
 * Registers the preview panel's keyboard shortcuts. Renders nothing. Must
 * mount under `OptimizationProvider` — only does so when personalization is
 * enabled (see `optimization-provider.tsx`).
 */
export function PreviewPanelHotkeys() {
  const isP13nEnabled = useIsP13nEnabled();
  const { resetUser } = useOptimizationActions();

  useEffect(() => {
    if (!isP13nEnabled) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      const hasModifiers = (event.metaKey || event.ctrlKey) && event.shiftKey && event.altKey;
      if (!hasModifiers) {
        return;
      }

      if (event.code === "KeyR") {
        event.preventDefault();
        resetUser();
      } else if (event.code === "KeyP") {
        event.preventDefault();
        const panel = document.querySelector(PANEL_TAG);
        const toggleButton = panel?.shadowRoot?.querySelector<HTMLButtonElement>(
          PANEL_TOGGLE_BUTTON_SELECTOR
        );
        toggleButton?.click();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isP13nEnabled, resetUser]);

  return null;
}
