import { PortalSectionView } from "@/components/portal/portal-section-view";

type Props = { params: Promise<{ locale: string }> };

export default async function AlertsPage({ params }: Props) {
  const { locale } = await params;
  return (
    <PortalSectionView
      locale={locale}
      title="Alerts & Preferences"
      intro="Choose email and text alerts so you never miss a due date or new statement."
      links={[
        {
          label: "Payment reminders",
          description: "Notify me before each payment is due.",
          href: "https://www.setf.com/login.aspx",
        },
        {
          label: "Paperless statements",
          description: "Turn on e-statements and reduce mail.",
          href: "https://www.setf.com/login.aspx",
        },
      ]}
    />
  );
}
