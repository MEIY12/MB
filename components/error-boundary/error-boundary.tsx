/**
 * Error Boundary Components
 *
 * Catches JavaScript errors in child components and displays fallback UI.
 * Prevents a single broken component from crashing the entire page.
 */

"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

import styles from "./error-boundary.module.css";

// =============================================================================
// Types
// =============================================================================

interface ErrorBoundaryProps {
  /** Content to render */
  children: ReactNode;
  /** Optional fallback UI to show when an error occurs */
  fallback?: ReactNode;
  /** Optional callback when an error is caught */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

// =============================================================================
// ErrorBoundary Component
// =============================================================================

/**
 * Wraps children in error handling to prevent crashes.
 *
 * How it works:
 * 1. Wraps children in a try/catch at the React level
 * 2. If a child throws during render, shows fallback UI
 * 3. Logs error to console (and optionally calls onError)
 * 4. Other components on the page continue working
 *
 * Limitations - does NOT catch errors in:
 * - Event handlers (use regular try/catch)
 * - Async code (promises, setTimeout)
 * - Server-side rendering
 * - Errors in the error boundary itself
 *
 * @example
 * ```tsx
 * <ErrorBoundary fallback={<p>Failed to load</p>}>
 *   <RiskyComponent />
 * </ErrorBoundary>
 * ```
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      // If a fallback is provided, use it; otherwise render nothing
      return this.props.fallback ?? null;
    }

    return this.props.children;
  }
}

// =============================================================================
// ComponentErrorFallback
// =============================================================================

/**
 * Default fallback for component rendering errors.
 * Shows a subtle error message visible to developers.
 */
export function ComponentErrorFallback() {
  return (
    <div className={styles.fallback}>
      <p className={styles.message}>This section couldn&apos;t be displayed.</p>
      {process.env.NODE_ENV === "development" && (
        <p className={styles.detail}>Check the console for error details.</p>
      )}
    </div>
  );
}
