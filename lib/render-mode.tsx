/**
 * Render Mode
 *
 * Tells components which "channel" they are being rendered for: the normal
 * `web` site or the phone-sized `mobile` preview (`/[locale]/mobile/*`).
 *
 * `ComponentResolver` reads this and, in `mobile` mode, prefers a config's
 * `mobile` layout map over its web layouts (see `component-registry.ts`).
 * Anything with no mobile variant simply renders its web component.
 *
 * Why a React context (and not a new `LayoutType`)? Collections choose a
 * `layoutType` per child, so a layoutType can't carry a page-wide mode.
 *
 * For purely visual tweaks you usually don't need this hook at all — use the
 * `mobile:` Tailwind variant (see `app/globals.css`) instead.
 */

"use client";

import { createContext, useContext } from "react";

export type RenderMode = "web" | "mobile";

const RenderModeContext = createContext<RenderMode>("web");

/** Wrap a subtree to set its render mode. The mobile layout does this once. */
export function RenderModeProvider({
  value,
  children,
}: {
  value: RenderMode;
  children: React.ReactNode;
}) {
  return <RenderModeContext.Provider value={value}>{children}</RenderModeContext.Provider>;
}

/** Current render mode; `"web"` when no provider is above. */
export function useRenderMode(): RenderMode {
  return useContext(RenderModeContext);
}
