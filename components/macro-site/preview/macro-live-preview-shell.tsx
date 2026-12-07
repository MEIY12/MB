"use client";

/**
 * Banco Macro live preview shell (mirrors kernel `LivePreviewProvider` + `ComponentResolver` split).
 *
 * - App layout: `LivePreviewProvider` initializes the Contentful SDK (draft-only inspector + updates).
 * - This shell: one CPA subscription on the `uniquePage` entry + preview context for inspector tags.
 *
 * @see docs/contentful/banco-macro-live-preview.md
 */
import type { Entry } from "contentful";
import type { ReactNode } from "react";

import { MacroPreviewProvider } from "../macro-preview-context";
import { useMacroLivePage } from "../use-macro-live-page";

export type MacroLivePreviewContext = {
  page: Entry | null;
  layoutFingerprint: string;
  revisionFingerprint: string;
};

type Props = {
  pageEntry: Entry | null;
  children: (ctx: MacroLivePreviewContext) => ReactNode;
};

export function MacroLivePreviewShell({ pageEntry, children }: Props) {
  const { page, layoutFingerprint, revisionFingerprint } = useMacroLivePage(pageEntry);

  return (
    <MacroPreviewProvider page={page} revisionFingerprint={revisionFingerprint}>
      {children({ page, layoutFingerprint, revisionFingerprint })}
    </MacroPreviewProvider>
  );
}
