"use client";

/**
 * NavBar Component
 *
 * Main navigation bar with mega menu support for desktop and
 * hamburger menu for mobile screens.
 *
 * Features:
 * - Desktop (md+): Horizontal navigation with mega menu dropdowns
 * - Mobile (<md): Hamburger button that opens a full-screen menu
 *
 * File Structure:
 * - nav-bar.tsx (this file): Main NavBar component and shared helpers
 * - types.ts: Shared type definitions
 * - desktop-nav.tsx: Desktop mega menu components
 * - mobile-nav.tsx: Mobile hamburger menu components
 */
import Image from "next/image";
import Link from "next/link";
import { NavigationMenu as NavigationMenuPrimitive } from "radix-ui";
import { useState } from "react";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { extractAssetData, filterValidEntries, getNavItemData } from "@/lib/contentful";
import { cn } from "@/lib/utils";

import { DesktopNavItem } from "./desktop-nav";
import { MobileMenu, MobileMenuButton } from "./mobile-nav";
import type { NavBarProps } from "./types";

// Re-export types and helpers for convenience
export type { NavBarProps, NavFields, NavItemData } from "./types";
export {
  filterValidEntries,
  getEditorialCallout,
  getNavChildren,
  getNavItemData,
  hasNavChildren,
} from "@/lib/contentful";

// =============================================================================
// Component
// =============================================================================

/**
 * Main navigation bar component.
 *
 * Features:
 * - Logo with link to home
 * - Desktop: Primary navigation with mega menu support (visible on md+)
 *   - L1: Top-level menu items
 *   - L2: Group headings within mega menu
 *   - L3: Links within groups
 * - Mobile: Hamburger menu with accordion-style navigation (visible below md)
 */
export function NavBar({ settings }: NavBarProps) {
  // Track whether the mobile menu is open or closed
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Extract fields from settings
  const logo = settings?.fields?.logo;
  const primaryNavigation = settings?.fields?.primaryNavigation;
  const secondaryNavigation = settings?.fields?.secondaryNavigation;
  const siteName = settings?.fields?.siteName ?? "Home";

  // Extract logo data from asset
  const logoData = extractAssetData(logo, siteName);

  // Filter navigation entries once
  const validNavEntries = filterValidEntries(primaryNavigation);
  const validSecondaryNavEntries = filterValidEntries(secondaryNavigation);

  return (
    <header className="bg-background/95 supports-backdrop-filter:bg-background/60 sticky top-0 z-50 w-full shadow-[inset_0_-1px_0_0_var(--border)] backdrop-blur group-has-[.component-preview]/preview:hidden">
      <div className="container flex h-16 items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          {logoData ? (
            <Image
              src={logoData.url}
              alt={logoData.alt}
              width={logoData.width ?? 120}
              height={logoData.height ?? 32}
              className="h-8 w-auto"
              priority
              unoptimized={logoData.contentType === "image/svg+xml"}
            />
          ) : (
            <span className="text-xl font-bold">{siteName}</span>
          )}
        </Link>

        {/* Desktop Navigation - hidden on mobile, visible on md and up */}
        {validNavEntries.length > 0 && (
          <NavigationMenu className="hidden md:flex">
            <NavigationMenuList>
              {validNavEntries.map((entry, index) => (
                <DesktopNavItem key={`nav-primary-${entry.sys.id}-${index}`} entry={entry} />
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        )}

        {/* Desktop Secondary Navigation - gear icon with dropdown */}
        {validSecondaryNavEntries.length > 0 && (
          <NavigationMenu viewport={false} className="hidden md:flex">
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuPrimitive.Trigger
                  className={cn(navigationMenuTriggerStyle(), "cursor-pointer")}
                >
                  <PhosphorIcon name="Gear" size={20} />
                  <span className="sr-only">Settings</span>
                </NavigationMenuPrimitive.Trigger>
                <NavigationMenuContent className="right-0 left-auto">
                  <ul className="w-[200px] p-2">
                    {validSecondaryNavEntries.map((entry, index) => {
                      const { label, href, icon } = getNavItemData(entry);
                      if (!label || !href) return null;
                      return (
                        <li key={`nav-secondary-${entry.sys.id}-${index}`}>
                          <NavigationMenuLink asChild>
                            <Link
                              href={href}
                              className="hover:bg-accent hover:text-accent-foreground block rounded-md px-3 py-2 text-sm transition-colors"
                            >
                              <span className="flex items-center gap-2">
                                {icon?.position === "start" && (
                                  <PhosphorIcon
                                    name={icon.componentName}
                                    weight={icon.weight}
                                    size={16}
                                  />
                                )}
                                <span>{label}</span>
                                {icon?.position === "end" && (
                                  <PhosphorIcon
                                    name={icon.componentName}
                                    weight={icon.weight}
                                    size={16}
                                  />
                                )}
                              </span>
                            </Link>
                          </NavigationMenuLink>
                        </li>
                      );
                    })}
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        )}

        {/* Mobile Menu Button - visible on mobile, hidden on md and up */}
        <MobileMenuButton
          isOpen={isMobileMenuOpen}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        />

        {/* Mobile Menu Panel - slides down from header when open */}
        <MobileMenu
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          primaryNavigation={validNavEntries}
          secondaryNavigation={validSecondaryNavEntries}
        />
      </div>
    </header>
  );
}
