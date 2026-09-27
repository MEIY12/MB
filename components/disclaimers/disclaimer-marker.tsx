/**
 * Disclaimer Marker Component
 *
 * Renders an inline superscript number pointing to a disclaimer (`layoutType="inline-block"`).
 * Used inside rich text; clicking scrolls to the page-level Disclaimers section.
 */
"use client";
import { useMicrocopy } from "@/components/global-settings";
import type { TypedEntry, WithClassName } from "@/components/rendering";
import type { TypeDisclaimerSkeleton } from "@/types/contentful/TypeDisclaimer";

import { useDisclaimersOptional } from "./disclaimers-provider";

/**
 * Renders a superscript number that links to the disclaimer entry.
 */
export function DisclaimerMarker({
  sys,
  className,
}: WithClassName<TypedEntry<TypeDisclaimerSkeleton>>) {
  const context = useDisclaimersOptional();
  const { getByKey } = useMicrocopy();

  if (!context) {
    return null;
  }

  const { getIndex } = context;
  const index = getIndex(sys.id);

  if (index === -1) {
    return null;
  }

  const displayNumber = index + 1;

  return (
    <sup className={className}>
      <a
        href="#disclaimers"
        aria-label={`${getByKey("disclaimer.view", "View disclaimer")} ${displayNumber}`}
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("disclaimers")?.scrollIntoView({ behavior: "smooth" });
        }}
      >
        {displayNumber}
      </a>
    </sup>
  );
}
