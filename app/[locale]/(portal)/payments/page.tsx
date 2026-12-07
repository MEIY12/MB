import { PortalSectionView } from "@/components/portal/portal-section-view";

type Props = { params: Promise<{ locale: string }> };

export default async function PaymentsPage({ params }: Props) {
  const { locale } = await params;
  return (
    <PortalSectionView
      locale={locale}
      title="Payments"
      intro="Pay online, schedule a future payment, or manage Auto Pay — no hold times."
      links={[
        {
          label: "Make a one-time payment",
          description: "Pay today from your linked bank or card.",
          href: "https://www.setf.com/login.aspx",
        },
        {
          label: "Set up or edit Auto Pay",
          description: "Automatic payments on your due date each month.",
          href: "auto-pay",
        },
        {
          label: "View payment history",
          description: "See past payments and confirmations.",
          href: "payment-history",
        },
      ]}
    />
  );
}
