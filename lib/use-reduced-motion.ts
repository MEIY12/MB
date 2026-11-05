/**
 * usePrefersReducedMotion
 *
 * True when the visitor (or an automated capture) asks for reduced motion. Autoplaying
 * carousels must not start their timers when this is true: it is both an accessibility
 * requirement and what keeps the compare tools (which emulate it) on the first slide.
 * Server render returns false so hydration matches; the first client render then updates.
 */
import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}
