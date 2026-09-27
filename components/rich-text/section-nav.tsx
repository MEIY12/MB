/**
 * Section Nav
 *
 * Shared in-page TOC for long-form pages (blog, support, case study).
 * Renders anchor links to heading ids from `extractHeadings` + scroll spy.
 */
"use client";

import { useMicrocopy } from "@/components/global-settings";
import { cn, cx } from "@/lib/utils";

import { type TocItem, useActiveHeading } from "./table-of-contents";

type SectionNavProps = {
  headings: TocItem[];
  className?: string;
};

/**
 * Renders an in-page table of contents for the given headings, or `null` when empty.
 * Hidden below 768px — on-page headings are enough on small screens.
 */
export function SectionNav({ headings, className }: SectionNavProps) {
  const { getByKey } = useMicrocopy();
  const activeId = useActiveHeading(headings.map((h) => h.id));
  const title = getByKey("nav.tableOfContentsLabel", "On this page");

  if (headings.length === 0) {
    return null;
  }

  return (
    <nav className={cx("desktopOnly", className)} aria-label={title}>
      <p className="mb-3 font-bold">{title}</p>
      <ul className="space-y-2">
        {headings.map((h) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(h.id)?.scrollIntoView({ behavior: "smooth" });
              }}
              className={cn(
                "block text-sm",
                activeId === h.id
                  ? "text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
