import { PortalSectionView } from "@/components/portal/portal-section-view";

type Props = { params: Promise<{ locale: string }> };

export default async function StatementsPage({ params }: Props) {
  const { locale } = await params;
  return (
    <PortalSectionView
      locale={locale}
      title="Statements & Documents"
      intro="Access monthly statements, payoff quotes, and year-end tax forms anytime."
      links={[
        {
          label: "Monthly statements",
          description: "View and download your latest statement PDF.",
          href: "https://www.setf.com/login.aspx",
        },
        {
          label: "Go paperless",
          description: "Get statements by email instead of mail.",
          href: "alerts",
        },
        {
          label: "Document requests",
          description: "Request verification letters or account history.",
          href: "messages",
        },
      ]}
    />
  );
}
