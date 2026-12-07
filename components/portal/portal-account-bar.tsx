"use client";

import Link from "next/link";

import { PhosphorIcon } from "@/components/ui/phosphor-icon";

/** Thin authenticated session strip above the main nav (demo portal chrome). */
export function PortalAccountBar() {
  return (
    <div className="border-border bg-muted/40 text-muted-foreground border-b text-sm">
      <div className="container flex h-9 flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2">
          <PhosphorIcon name="ShieldCheck" size={16} className="text-primary" weight="fill" />
          <span>
            Signed in as <strong className="text-foreground font-medium">Jordan M.</strong>
            <span className="hidden sm:inline"> · Last sign-in Dec 4, 2026 at 9:14 AM ET</span>
          </span>
        </p>
        <div className="flex items-center gap-3">
          <Link
            href="https://www.setf.com/contact-us"
            className="hover:text-foreground transition-colors"
          >
            Chat
          </Link>
          <span aria-hidden className="text-border">
            |
          </span>
          <button type="button" className="hover:text-foreground transition-colors">
            Español
          </button>
          <span aria-hidden className="text-border">
            |
          </span>
          <button
            type="button"
            className="text-primary hover:text-primary-hover font-medium transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
