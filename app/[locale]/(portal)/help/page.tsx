import type { Metadata } from "next";

import { HelpSupportView } from "@/components/portal/help-support-view";

type Props = { params: Promise<{ locale: string }> };

export const metadata: Metadata = {
  title: "Help & Support | Southeast Toyota Finance",
  description: "Self-service help, FAQs, and secure support for your Toyota finance account.",
};

export default async function HelpSupportPage({ params }: Props) {
  const { locale } = await params;
  return <HelpSupportView locale={locale} />;
}
