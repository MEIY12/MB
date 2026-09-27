"use client";

/**
 * Mobile Navigation Components
 *
 * Components for the mobile hamburger menu navigation.
 * These are only visible on screens smaller than md breakpoint.
 *
 * Hierarchy:
 * - MobileMenuButton: Hamburger/X toggle button in the header
 * - MobileMenu: Full-screen overlay panel
 *   - MobileNavItem (L1): Top-level accordion items
 *     - MobileNavGroup (L2): Sub-groups within an L1 item
 *       - MobileNavLink (L3): Individual links
 *
 * Animation Flow:
 * ┌─────────────────────────────────────────────────────────────┐
 * │  isOpen: true                                               │
 * │     ↓                                                       │
 * │  isVisible: true, isClosing: false                          │
 * │     ↓                                                       │
 * │  Menu renders with "animate-in slide-in-from-top-full"      │
 * │     ↓                                                       │
 * │  isOpen: false (user closes menu)                           │
 * │     ↓                                                       │
 * │  isClosing: true (triggers exit animation)                  │
 * │     ↓                                                       │
 * │  Menu animates with "animate-out slide-out-to-top-full"     │
 * │     ↓                                                       │
 * │  onAnimationEnd fires                                       │
 * │     ↓                                                       │
 * │  isVisible: false, isClosing: false                         │
 * │     ↓                                                       │
 * │  Menu unmounts                                              │
 * └─────────────────────────────────────────────────────────────┘
 */
import type { Entry } from "contentful";
import Link from "next/link";
import { useEffect, useReducer, useState } from "react";

import { useMicrocopy } from "@/components/global-settings";
import { Badge } from "@/components/ui/badge";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { type IconData, filterValidEntries, getNavItemData } from "@/lib/contentful";
import { cn } from "@/lib/utils";

// =============================================================================
// Components
// =============================================================================

/**
 * Hamburger/Close toggle button for mobile menu.
 *
 * Shows a hamburger icon (☰) when menu is closed,
 * and an X icon when menu is open.
 */
export function MobileMenuButton({ isOpen, onClick }: { isOpen: boolean; onClick: () => void }) {
  const { getByKey } = useMicrocopy();
  return (
    <button
      type="button"
      onClick={onClick}
      className="hover:bg-accent flex h-10 w-10 cursor-pointer items-center justify-center rounded-md md:hidden"
      aria-label={
        isOpen ? getByKey("nav.closeMenu", "Close menu") : getByKey("nav.openMenu", "Open menu")
      }
      aria-expanded={isOpen}
      aria-controls="mobile-menu"
    >
      {/* Show X when open, hamburger (List) when closed */}
      {isOpen ? <PhosphorIcon name="X" size={24} /> : <PhosphorIcon name="List" size={24} />}
    </button>
  );
}

/**
 * Individual link in the mobile menu.
 *
 * Used for L3 links and simple L1/L2 items without children.
 * Calls onNavigate when clicked to close the mobile menu.
 */
function MobileNavLink({
  href,
  label,
  tag,
  icon,
  onNavigate,
}: {
  href: string;
  label: string;
  tag?: "Featured" | "New";
  icon?: IconData;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="hover:bg-accent flex items-center gap-1.5 rounded-md px-3 py-2 text-base transition-colors"
    >
      {icon && icon.position !== "end" && (
        <PhosphorIcon name={icon.componentName} weight={icon.weight} size={18} />
      )}
      <span>{label}</span>
      {icon?.position === "end" && (
        <PhosphorIcon name={icon.componentName} weight={icon.weight} size={18} />
      )}
      {tag && <Badge variant={tag.toLowerCase() as "featured" | "new"}>{tag}</Badge>}
    </Link>
  );
}

/**
 * L2 group in the mobile menu.
 *
 * If the group has children (L3 links), it renders as an expandable section
 * with an accordion-style toggle. If it has no children, it's a simple link.
 */
function MobileNavGroup({ entry, onNavigate }: { entry: Entry; onNavigate: () => void }) {
  // Track whether this group's accordion is expanded
  const [isExpanded, setIsExpanded] = useState(false);

  const { label, href, tag, icon, hasChildren, children } = getNavItemData(entry);

  // Items without a label/title should not render
  if (!label) return null;

  // If this L2 has no children, render as a simple link
  if (!hasChildren) {
    if (!href) return null;

    return (
      <MobileNavLink href={href} label={label} tag={tag} icon={icon} onNavigate={onNavigate} />
    );
  }

  // L2 with children: render as expandable accordion
  return (
    <div className="space-y-1">
      {/* Group header - can be clicked to expand/collapse */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="text-muted-foreground hover:bg-accent hover:text-foreground flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm font-semibold tracking-wider uppercase transition-colors"
        aria-expanded={isExpanded}
      >
        <span className="flex items-center gap-1.5">
          {icon && icon.position !== "end" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={14} />
          )}
          <span>{label}</span>
          {icon?.position === "end" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={14} />
          )}
          {tag && <Badge variant={tag.toLowerCase() as "featured" | "new"}>{tag}</Badge>}
        </span>
        <PhosphorIcon
          name="CaretDown"
          size={16}
          className={cn("transition-transform duration-200", isExpanded && "rotate-180")}
        />
      </button>

      {/* Collapsible children - only visible when expanded */}
      {isExpanded && (
        <div className="border-border ml-3 space-y-1 border-l pl-3">
          {/* L3 links */}
          {children.map((child, index) => {
            const childData = getNavItemData(child);

            // Skip children without label/title or href
            if (!childData.label || !childData.href) return null;

            return (
              <MobileNavLink
                key={`mobile-l3-${child.sys.id}-${index}`}
                href={childData.href}
                label={childData.label}
                tag={childData.tag}
                icon={childData.icon}
                onNavigate={onNavigate}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * L1 item in the mobile menu.
 *
 * If the item has children (L2 groups), it renders as an expandable accordion.
 * If it has no children, it's a simple link.
 */
function MobileNavItem({
  entry,
  onNavigate,
  isLast = false,
}: {
  entry: Entry;
  onNavigate: () => void;
  isLast?: boolean;
}) {
  // Track whether this item's accordion is expanded
  const [isExpanded, setIsExpanded] = useState(false);

  const { label, href, tag, icon, hasChildren, children } = getNavItemData(entry);

  // Items without a label/title should not render
  if (!label) return null;

  // If this L1 has no children, render as a simple link
  if (!hasChildren) {
    if (!href) return null;

    return (
      <MobileNavLink href={href} label={label} tag={tag} icon={icon} onNavigate={onNavigate} />
    );
  }

  // L1 with children: render as expandable accordion
  return (
    <div className={cn("border-border", !isLast && "border-b")}>
      {/* L1 header - can be clicked to expand/collapse */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="hover:bg-accent flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-3 text-left text-lg font-medium transition-colors"
        aria-expanded={isExpanded}
      >
        <span className="flex items-center gap-1.5">
          {icon && icon.position !== "end" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={20} />
          )}
          <span>{label}</span>
          {icon?.position === "end" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={20} />
          )}
        </span>
        <PhosphorIcon
          name="CaretDown"
          size={20}
          className={cn("transition-transform duration-200", isExpanded && "rotate-180")}
        />
      </button>

      {/* Collapsible children - only visible when expanded */}
      {isExpanded && (
        <div className="mt-1 space-y-2 px-2">
          {/* L2 groups */}
          {children.map((child, index) => (
            <MobileNavGroup
              key={`mobile-l2-${child.sys.id}-${index}`}
              entry={child}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Full-screen mobile menu panel.
 *
 * Opens when the hamburger button is clicked and fills the screen below the header.
 * Uses a two-state animation system to handle both enter and exit animations.
 *
 * Features:
 * - Positioned below the header (top-16 = 4rem)
 * - Fills remaining viewport height
 * - Animates in (slides down) and out (slides up)
 * - Scrollable navigation content
 * - Closes when a link is clicked
 * - Closes when Escape key is pressed
 * - Locks body scroll when open
 */
export function MobileMenu({
  isOpen,
  onClose,
  primaryNavigation,
  secondaryNavigation,
}: {
  isOpen: boolean;
  onClose: () => void;
  primaryNavigation?: Entry[];
  secondaryNavigation?: Entry[];
}) {
  const { getByKey } = useMicrocopy();
  // -------------------------------------------------------------------------
  // Animation State Machine
  // -------------------------------------------------------------------------
  // Uses a reducer to manage animation phases without calling setState in effects.
  //
  // States:
  // - "closed": Menu is hidden, not in DOM
  // - "opening": Menu is visible, playing enter animation
  // - "closing": Menu is visible, playing exit animation
  //
  // Transitions:
  // - OPEN: closed → opening
  // - CLOSE: opening → closing
  // - ANIMATION_END: closing → closed (only when closing)
  // -------------------------------------------------------------------------
  type AnimationState = "closed" | "opening" | "closing";
  type AnimationAction = { type: "OPEN" } | { type: "CLOSE" } | { type: "ANIMATION_END" };

  function animationReducer(state: AnimationState, action: AnimationAction): AnimationState {
    switch (action.type) {
      case "OPEN":
        return "opening";
      case "CLOSE":
        return state === "opening" ? "closing" : state;
      case "ANIMATION_END":
        return state === "closing" ? "closed" : state;
      default:
        return state;
    }
  }

  const [animationState, dispatch] = useReducer(animationReducer, isOpen ? "opening" : "closed");

  // Derive visibility and closing state from animation state
  const isVisible = animationState !== "closed";
  const isClosing = animationState === "closing";

  // Dispatch OPEN/CLOSE based on isOpen prop changes
  // This is safe because dispatch doesn't cause cascading renders
  if (isOpen && animationState === "closed") {
    dispatch({ type: "OPEN" });
  } else if (!isOpen && animationState === "opening") {
    dispatch({ type: "CLOSE" });
  }

  // Handle Escape key to close menu
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    // Only add listener when menu is open
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    // Cleanup: remove listener when menu closes or component unmounts
    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (isOpen) {
      // Lock body scrolling
      document.body.style.overflow = "hidden";
    } else {
      // Restore body scrolling
      document.body.style.overflow = "";
    }

    // Cleanup: restore scrolling when component unmounts
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Called when exit animation completes - fully hide the menu
  function handleAnimationEnd() {
    dispatch({ type: "ANIMATION_END" });
  }

  // Filter navigation entries once
  const validNavEntries = filterValidEntries(primaryNavigation);
  const validSecondaryNavEntries = filterValidEntries(secondaryNavigation);

  // Don't render anything if menu is not visible
  if (!isVisible) return null;

  return (
    // Outer wrapper clips the menu during animation so it appears from behind the header
    <div className="fixed inset-x-0 top-16 z-40 h-[calc(100vh-4rem)] overflow-hidden md:hidden">
      <nav
        id="mobile-menu"
        className={cn(
          "bg-background fill-mode-forwards h-full overflow-y-auto py-4 duration-200",
          // Apply enter or exit animation based on state
          isClosing ? "animate-out slide-out-to-top-full" : "animate-in slide-in-from-top-full"
        )}
        role="dialog"
        aria-modal="true"
        aria-label={getByKey("nav.mobileLabel", "Mobile navigation menu")}
        onAnimationEnd={handleAnimationEnd}
      >
        {/* Primary navigation items */}
        <div className="container px-4">
          {validNavEntries.map((entry, index) => (
            <MobileNavItem
              key={`mobile-primary-${entry.sys.id}-${index}`}
              entry={entry}
              onNavigate={onClose}
              isLast={index === validNavEntries.length - 1}
            />
          ))}
        </div>

        {/* Secondary navigation items - L1 only, no children */}
        {validSecondaryNavEntries.length > 0 && (
          <div className="container mt-8 border-t px-4 pt-8">
            {validSecondaryNavEntries.map((entry, index) => {
              const { label, href, icon } = getNavItemData(entry);
              if (!label || !href) return null;
              return (
                <Link
                  key={`mobile-secondary-${entry.sys.id}-${index}`}
                  href={href}
                  onClick={onClose}
                  className="hover:bg-accent flex items-center gap-1.5 rounded-md px-3 py-2 text-base transition-colors"
                >
                  {icon && icon.position !== "end" && (
                    <PhosphorIcon name={icon.componentName} weight={icon.weight} size={18} />
                  )}
                  <span>{label}</span>
                  {icon?.position === "end" && (
                    <PhosphorIcon name={icon.componentName} weight={icon.weight} size={18} />
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </nav>
    </div>
  );
}
