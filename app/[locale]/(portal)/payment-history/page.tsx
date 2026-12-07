import { PortalSectionView } from "@/components/portal/portal-section-view";

type Props = { params: Promise<{ locale: string }> };

export default async function PaymentHistoryPage({ params }: Props) {
  const { locale } = await params;
  return (
    <PortalSectionView
      locale={locale}
      title="Payment History"
      intro="Review recent payments and download confirmations for your records."
      links={[
        {
          label: "Last 12 months",
          description: "See amount, date, and status for each payment.",
          href: "https://www.setf.com/login.aspx",
        },
        {
          label: "Need a receipt?",
          description: "Download or email a payment confirmation.",
          href: "messages",
        },
      ]}
    />
  );
}
