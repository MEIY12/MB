/**
 * Locale Layout — draft live preview wraps portal and CMS route groups.
 *
 * Layout: /[locale]/*
 */
import { draftMode } from "next/headers";

import { LivePreviewProvider } from "@/components/preview";
import { getEnvironment, getSpaceId } from "@/lib/contentful";

type LocaleLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  const { isEnabled } = await draftMode();

  return (
    <LivePreviewProvider
      locale={locale}
      isEnabled={isEnabled}
      space={getSpaceId()}
      environment={getEnvironment()}
    >
      {children}
    </LivePreviewProvider>
  );
}
