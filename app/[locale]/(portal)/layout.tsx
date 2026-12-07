import { headers } from "next/headers";

import { PortalShell } from "@/components/portal";
import { PATHNAME_HEADER } from "@/proxy";

type PortalLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

/** Account portal — Live Preview is on `[locale]/layout.tsx`; no CMS settings tree here. */
export default async function PortalLayout({ children, params }: PortalLayoutProps) {
  const { locale } = await params;
  const pathname = (await headers()).get(PATHNAME_HEADER) ?? `/${locale}`;

  return (
    <PortalShell locale={locale} pathname={pathname}>
      {children}
    </PortalShell>
  );
}
