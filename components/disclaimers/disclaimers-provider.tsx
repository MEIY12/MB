/**
 * Disclaimers Provider
 *
 * Provides disclaimer entries via React Context so that components
 * anywhere in the tree can access the ordered list of disclaimers.
 */
"use client";
import { type ReactNode, createContext, useCallback, useContext, useMemo } from "react";

import type { TypedEntry } from "@/components/rendering";
import type { TypeDisclaimerSkeleton } from "@/types/contentful/TypeDisclaimer";

// =============================================================================
// Types
// =============================================================================

type DisclaimerEntry = TypedEntry<TypeDisclaimerSkeleton>;

type DisclaimersContextValue = {
  /** Ordered array of disclaimer entries as they appear in the content */
  disclaimers: DisclaimerEntry[];
  /** Gets the 0-based index of a disclaimer by its entry ID */
  getIndex: (id: string) => number;
};

type DisclaimersProviderProps = {
  /** Pre-computed array of disclaimer entries (from findEntriesByContentType) */
  disclaimers: DisclaimerEntry[];
  children: ReactNode;
};

// =============================================================================
// Context
// =============================================================================

const DisclaimersContext = createContext<DisclaimersContextValue | null>(null);

// =============================================================================
// Hook
// =============================================================================

/**
 * Access the disclaimers context.
 *
 * @example
 * ```tsx
 * const { disclaimers, getIndex } = useDisclaimers();
 * const index = getIndex(disclaimerId); // 0-based index
 * ```
 */
export function useDisclaimers(): DisclaimersContextValue {
  const context = useContext(DisclaimersContext);

  if (!context) {
    throw new Error("useDisclaimers must be used within a DisclaimersProvider");
  }

  return context;
}

/**
 * Safely access disclaimers context, returning null if not available.
 * Useful for components that may render outside the provider.
 */
export function useDisclaimersOptional(): DisclaimersContextValue | null {
  return useContext(DisclaimersContext);
}

// =============================================================================
// Provider
// =============================================================================

/**
 * Provides disclaimer entries to the component tree.
 *
 * @example
 * ```tsx
 * const disclaimers = findEntriesByContentType(data, "disclaimer");
 *
 * <DisclaimersProvider disclaimers={disclaimers}>
 *   <ComponentResolver data={data} layoutType="page" />
 *   <Disclaimers />
 * </DisclaimersProvider>
 * ```
 */
export function DisclaimersProvider({ disclaimers, children }: DisclaimersProviderProps) {
  const indexMap = useMemo(() => {
    const map = new Map<string, number>();
    disclaimers.forEach((entry, index) => {
      map.set(entry.sys.id, index);
    });
    return map;
  }, [disclaimers]);

  const getIndex = useCallback((id: string) => indexMap.get(id) ?? -1, [indexMap]);

  const value = useMemo(() => ({ disclaimers, getIndex }), [disclaimers, getIndex]);

  return <DisclaimersContext.Provider value={value}>{children}</DisclaimersContext.Provider>;
}
