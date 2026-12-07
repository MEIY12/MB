import { PortalSectionView } from "@/components/portal/portal-section-view";

type Props = { params: Promise<{ locale: string }> };

export default async function AutoPayPage({ params }: Props) {
  const { locale } = await params;
  return (
    <PortalSectionView
      locale={locale}
      title="Auto Pay"
      intro="Auto Pay is on for account •••• 3847. Manage your schedule and payment method here."
      links={[
        {
          label: "Change payment method",
          description: "Update bank account or card on file.",
          href: "https://www.setf.com/login.aspx",
        },
        {
          label: "Pause or cancel Auto Pay",
          description: "Stop automatic withdrawals before the next due date.",
          href: "https://www.setf.com/login.aspx",
        },
      ]}
    />
  );
}
