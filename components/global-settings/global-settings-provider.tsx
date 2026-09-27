/**
 * Global Settings Provider
 *
 * Provides app-wide settings and microcopy (fetched from Contentful) to all downstream components.
 * Settings include navigation, footer, and other global configuration.
 * Microcopy provides key-value pairs for UI strings.
 */

"use client";

import { createContext, useCallback, useContext, useMemo } from "react";

import type { TypeGlobalSettings, TypeMicrocopy } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

/** Resolved global settings entry with all linked content expanded */
type ResolvedGlobalSettings = TypeGlobalSettings<undefined, string>;

/** Resolved microcopy entry */
type ResolvedMicrocopy = TypeMicrocopy<undefined, string>;

interface GlobalSettingsContextValue {
  settings: ResolvedGlobalSettings | null;
}

interface MicrocopyContextValue {
  microcopy: ResolvedMicrocopy[];
  /** Get a microcopy value by its key, with optional fallback */
  getByKey: {
    (key: string): string | undefined;
    (key: string, fallback: string): string;
  };
}

interface GlobalSettingsProviderProps {
  settings: ResolvedGlobalSettings | null;
  microcopy: ResolvedMicrocopy[];
  children: React.ReactNode;
}

// =============================================================================
// Contexts
// =============================================================================

const GlobalSettingsContext = createContext<GlobalSettingsContextValue | null>(null);
const MicrocopyContext = createContext<MicrocopyContextValue | null>(null);

// =============================================================================
// Provider Component
// =============================================================================

/**
 * Wraps the app with settings and microcopy context for global access.
 *
 * Features:
 * - Provides Contentful global settings (nav, footer, etc.)
 * - Provides microcopy entries with lookup by key
 *
 * Should be rendered once at the layout level.
 *
 * ## Why useCallback and useMemo?
 *
 * React Context triggers a re-render in all consuming components whenever the
 * context value changes (by reference). Without memoization:
 *
 * 1. `getByKey` would be a new function on every render, causing `microcopyValue`
 *    to be a new object, triggering re-renders in all `useMicrocopy()` consumers.
 *
 * 2. `settingsValue` and `microcopyValue` would be new objects on every render,
 *    even if `settings` and `microcopy` haven't changed.
 *
 * By using `useCallback` for functions and `useMemo` for context value objects,
 * we ensure consumers only re-render when the actual data changes, not on every
 * parent render.
 */
export function GlobalSettingsProvider({
  settings,
  microcopy,
  children,
}: GlobalSettingsProviderProps) {
  // Memoize the lookup function so it maintains referential equality
  // across renders when `microcopy` hasn't changed
  const getByKey = useCallback(
    (key: string, fallback?: string) => {
      const entry = microcopy.find((entry) => entry.fields.key === key);
      return entry?.fields.value ?? fallback;
    },
    [microcopy]
  ) as MicrocopyContextValue["getByKey"];

  // Memoize context values to prevent unnecessary re-renders in consumers.
  // Only creates a new object when dependencies actually change.
  const microcopyValue = useMemo(() => ({ microcopy, getByKey }), [microcopy, getByKey]);

  const settingsValue = useMemo(() => ({ settings }), [settings]);

  return (
    <GlobalSettingsContext.Provider value={settingsValue}>
      <MicrocopyContext.Provider value={microcopyValue}>{children}</MicrocopyContext.Provider>
    </GlobalSettingsContext.Provider>
  );
}

// =============================================================================
// Hooks
// =============================================================================

/**
 * Access global settings from any client component.
 *
 * @example
 * ```tsx
 * function NavBar() {
 *   const { settings } = useGlobalSettings();
 *   return <nav>{settings?.fields?.navigation}</nav>;
 * }
 * ```
 */
export function useGlobalSettings() {
  const context = useContext(GlobalSettingsContext);
  if (!context) {
    throw new Error("useGlobalSettings must be used within GlobalSettingsProvider");
  }
  return context;
}

/**
 * Select specific data from global settings to minimize re-renders.
 *
 * @example
 * ```tsx
 * function Footer() {
 *   const copyright = useGlobalSettingsSelector(
 *     useCallback((s) => s?.fields.copyright, [])
 *   );
 *   return <footer>{copyright}</footer>;
 * }
 * ```
 */
export function useGlobalSettingsSelector<T>(
  selector: (settings: ResolvedGlobalSettings | null) => T
): T {
  const { settings } = useGlobalSettings();
  return useMemo(() => selector(settings), [settings, selector]);
}

/**
 * Access default SEO metadata from global settings.
 *
 * @example
 * ```tsx
 * function PageHead() {
 *   const seo = useDefaultSeoMetadata();
 *   return <title>{seo?.fields.title}</title>;
 * }
 * ```
 */
export function useDefaultSeoMetadata() {
  return useGlobalSettingsSelector(useCallback((s) => s?.fields.defaultSeoMetadata ?? null, []));
}

/**
 * Access microcopy from any client component.
 *
 * @example
 * ```tsx
 * function BlogSection() {
 *   const { getByKey } = useMicrocopy();
 *   // Without fallback - may be undefined
 *   const label = getByKey("blog.relatedPosts");
 *   // With fallback - always returns a string
 *   const labelWithFallback = getByKey("blog.relatedPosts", "Related Posts");
 *   return <h2>{labelWithFallback}</h2>;
 * }
 * ```
 */
export function useMicrocopy() {
  const context = useContext(MicrocopyContext);
  if (!context) {
    throw new Error("useMicrocopy must be used within GlobalSettingsProvider");
  }
  return context;
}

/**
 * Safely access microcopy context, returning null if the provider is missing.
 * Prefer `useMicrocopy()` in normal UI; use this for leaf chrome (e.g. Disclaimers)
 * that should no-op instead of crashing the page.
 */
export function useMicrocopyOptional() {
  return useContext(MicrocopyContext);
}
