"use client";
/**
 * Footer Component
 *
 * Site footer with navigation columns. Displays L1 items as column headings
 * and L2 items as links beneath them. L3 and deeper levels are not shown.
 */
import type { Entry } from "contentful";
import Link from "next/link";

import { useMicrocopy } from "@/components/global-settings";
import { Badge } from "@/components/ui/badge";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { filterValidEntries, getNavItemData } from "@/lib/contentful";
import type { TypeGlobalSettings } from "@/types/contentful";

// =============================================================================
// Types
// =============================================================================

interface FooterProps {
  /** Global settings entry containing footer navigation */
  settings?: TypeGlobalSettings<undefined, string> | null;
}

// =============================================================================
// Components
// =============================================================================

/** Shared link styles for footer navigation */
const FOOTER_LINK_STYLES = "text-muted-foreground hover:text-foreground text-sm transition-colors";

/**
 * Renders a single L2 navigation link.
 */
function FooterLink({ entry }: { entry: Entry }) {
  const { label, href, icon, tag } = getNavItemData(entry);

  if (!label || !href) return null;

  return (
    <li>
      <Link href={href} className={`${FOOTER_LINK_STYLES} inline-flex items-center gap-1.5`}>
        {icon?.position === "start" && (
          <PhosphorIcon name={icon.componentName} weight={icon.weight} size={14} />
        )}
        <span>{label}</span>
        {icon?.position === "end" && (
          <PhosphorIcon name={icon.componentName} weight={icon.weight} size={14} />
        )}
        {tag && <Badge variant={tag.toLowerCase() as "featured" | "new"}>{tag}</Badge>}
      </Link>
    </li>
  );
}

/**
 * Renders a single legal navigation link.
 * Separator is handled via CSS border (hidden on mobile, visible on sm+).
 */
function LegalLink({ entry }: { entry: Entry }) {
  const { label, href, icon } = getNavItemData(entry);

  if (!label || !href) return null;

  return (
    <Link
      href={href}
      className={`${FOOTER_LINK_STYLES} border-border inline-flex items-center gap-1.5 sm:border-l sm:pl-3 sm:first:border-l-0 sm:first:pl-0`}
    >
      {icon?.position === "start" && (
        <PhosphorIcon name={icon.componentName} weight={icon.weight} size={14} />
      )}
      <span>{label}</span>
      {icon?.position === "end" && (
        <PhosphorIcon name={icon.componentName} weight={icon.weight} size={14} />
      )}
    </Link>
  );
}

/**
 * Renders a footer column with L1 heading and L2 links.
 */
function FooterColumn({ entry }: { entry: Entry }) {
  const { label, href, icon, children } = getNavItemData(entry);

  if (!label) return null;

  // Get L2 items (children of this L1)
  const l2Items = filterValidEntries(children);

  return (
    <div className="space-y-4">
      {/* L1 Heading - clickable if it has an href */}
      {href ? (
        <Link
          href={href}
          className="text-foreground hover:text-muted-foreground inline-flex items-center gap-1.5 text-sm font-semibold transition-colors"
        >
          {icon?.position === "start" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={14} />
          )}
          <span>{label}</span>
          {icon?.position === "end" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={14} />
          )}
        </Link>
      ) : (
        <h3 className="text-foreground flex items-center gap-1.5 text-sm font-semibold">
          {icon?.position === "start" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={14} />
          )}
          <span>{label}</span>
          {icon?.position === "end" && (
            <PhosphorIcon name={icon.componentName} weight={icon.weight} size={14} />
          )}
        </h3>
      )}

      {/* L2 Links */}
      {l2Items.length > 0 && (
        <ul className="space-y-3">
          {l2Items.map((child, index) => (
            <FooterLink key={`footer-l2-${child.sys.id}-${index}`} entry={child} />
          ))}
        </ul>
      )}
    </div>
  );
}

// =============================================================================
// Constants
// =============================================================================

/** Maps item count to Tailwind lg: grid column class */
const LG_GRID_COLS: Record<number, string> = {
  1: "lg:grid-cols-1",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
};

// =============================================================================
// Main Component
// =============================================================================

/**
 * Main footer component.
 *
 * Displays navigation columns from the footerNavigation field in global settings.
 * Each L1 item becomes a column heading, with L2 items as links beneath.
 * Also renders legal navigation links and copyright text.
 */
export function Footer({ settings }: FooterProps) {
  const { getByKey } = useMicrocopy();

  const footerNavigation = settings?.fields?.footerNavigation;
  const legalNavigation = settings?.fields?.legalNavigation;
  const copyright = settings?.fields?.copyright;

  const validFooterItems = filterValidEntries(footerNavigation);
  const validLegalItems = filterValidEntries(legalNavigation);

  // Don't render footer if no content at all
  if (validFooterItems.length === 0 && validLegalItems.length === 0 && !copyright) {
    return null;
  }

  // Determine desktop column count (cap at 5)
  const columnCount = Math.min(validFooterItems.length, 5);
  const lgGridClass = LG_GRID_COLS[columnCount] || "lg:grid-cols-5";

  return (
    <footer className="border-border border-t group-has-[.component-preview]/preview:hidden">
      {/* Footer Navigation */}
      {validFooterItems.length > 0 && (
        <div className="container py-8 md:py-12">
          <nav
            className={`grid grid-cols-2 gap-8 md:grid-cols-3 ${lgGridClass}`}
            aria-label={getByKey("nav.footerLabel", "Footer navigation")}
          >
            {validFooterItems.map((entry, index) => (
              <FooterColumn key={`footer-l1-${entry.sys.id}-${index}`} entry={entry} />
            ))}
          </nav>
        </div>
      )}

      {/* Legal Navigation & Copyright */}
      {(validLegalItems.length > 0 || copyright) && (
        <div className="container flex flex-col items-center gap-4 py-6 md:py-8">
          {/* Legal Links */}
          {validLegalItems.length > 0 && (
            <nav
              className="flex flex-col items-center gap-2 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-3 sm:gap-y-2"
              aria-label={getByKey("nav.legalLabel", "Legal navigation")}
            >
              {validLegalItems.map((entry, index) => (
                <LegalLink key={`legal-${entry.sys.id}-${index}`} entry={entry} />
              ))}
            </nav>
          )}

          {/* Copyright */}
          {copyright && (
            <p className="text-muted-foreground text-sm">
              &copy; {new Date().getFullYear()} {copyright}
            </p>
          )}
        </div>
      )}
    </footer>
  );
}
