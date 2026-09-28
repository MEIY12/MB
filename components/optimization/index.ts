/**
 * Optimization Public API
 *
 * Single import path for the Contentful Optimization SDK wiring: the
 * provider (mounts the SDK + exposes `useIsP13nEnabled`) and the entry
 * wrapper that `ComponentResolver` uses to get analytics + variant
 * resolution on every rendered entry.
 */

export { OptimizationProvider, useIsP13nEnabled } from "./optimization-provider";
export { OptimizedEntryWrapper } from "./optimized-entry-wrapper";
export { MergeTag } from "./merge-tag";
export { PreviewPanel } from "./preview-panel";
export { PreviewPanelHotkeys } from "./preview-panel-hotkeys";
