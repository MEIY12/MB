/**
 * NavBar Types
 *
 * Shared type definitions for navigation components.
 */
import type { TypeGlobalSettings } from "@/types/contentful";

// Re-export navigation types from utils
export type { NavFields, NavItemData } from "@/lib/contentful";

// =============================================================================
// Component Props
// =============================================================================

export interface NavBarProps {
  /** Global settings entry containing logo, navigation, and site name */
  settings?: TypeGlobalSettings<undefined, string> | null;
}
