import type { Entry } from "contentful";
import type { Metadata } from "next";
import { draftMode } from "next/headers";

import { MacroHomePageClient } from "@/components/macro-site/macro-home-page-client";
import { getPageByPath } from "@/lib/contentful";
import { getTimelineFromRequest } from "@/lib/contentful/timeline";
import { MACRO_HOME_SLUG } from "@/lib/macro-home/content";

export const metadata: Metadata = {
  title: "Banco Macro",
  description: "Banco Macro — Inicio",
};

type PageProps = {
  params: Promise<{ locale: string }>;
};

/**
 * Macro marketing home — Contentful `uniquePage` + live preview.
 * @see docs/contentful/banco-macro-live-preview.md
 */
export default async function MacroHomeRoute({ params }: PageProps) {
  const { locale } = await params;
  const { isEnabled: isPreview } = await draftMode();
  const timeline = await getTimelineFromRequest();

  const result = await getPageByPath([MACRO_HOME_SLUG], locale, isPreview, timeline);
  const pageEntry = result?.entry as Entry | undefined;

  return <MacroHomePageClient pageEntry={pageEntry ?? null} />;
}
