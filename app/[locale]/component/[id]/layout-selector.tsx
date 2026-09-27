/**
 * Layout Selector
 *
 * Client component for selecting layout types in the component preview.
 */
"use client";
import { useState } from "react";

import { ComponentResolver, type ContentfulEntry, type LayoutType } from "@/components/rendering";

import styles from "./component-preview.module.css";

// =============================================================================
// Types
// =============================================================================

type LayoutSelectorProps = {
  data: ContentfulEntry;
  availableLayouts: LayoutType[];
  extraProps?: Record<string, unknown>;
};

// =============================================================================
// Component
// =============================================================================

export function LayoutSelector({ data, availableLayouts, extraProps }: LayoutSelectorProps) {
  const [selectedLayout, setSelectedLayout] = useState<LayoutType>(
    availableLayouts[0] ?? "generic"
  );

  return (
    <div className="stack container">
      <div className={styles.layoutControls}>
        <label htmlFor="layout-select" className={styles.layoutLabel}>
          Render Type:
        </label>
        <select
          id="layout-select"
          value={selectedLayout}
          onChange={(e) => setSelectedLayout(e.target.value as LayoutType)}
          className={styles.layoutSelect}
        >
          {availableLayouts.map((layout) => (
            <option key={layout} value={layout}>
              {layout}
            </option>
          ))}
        </select>
      </div>
      <ComponentResolver data={data} layoutType={selectedLayout} extraProps={extraProps} />
    </div>
  );
}
