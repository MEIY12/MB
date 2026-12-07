import { PortalSectionView } from "@/components/portal/portal-section-view";

type Props = { params: Promise<{ locale: string }> };

export default async function AccountPage({ params }: Props) {
  const { locale } = await params;
  return (
    <PortalSectionView
      locale={locale}
      title="Account Details"
      intro="Review your contract, vehicle, and contact information in one place."
      links={[
        {
          label: "Vehicle & contract",
          description: "2023 Toyota RAV4 XLE — view term, VIN, and mileage.",
          href: "https://www.setf.com/login.aspx",
        },
        {
          label: "Update contact info",
          description: "Change address, phone, or email online.",
          href: "https://www.setf.com/login.aspx",
        },
        {
          label: "Alerts & preferences",
          description: "Choose how we notify you about payments and documents.",
          href: "alerts",
        },
      ]}
    />
  );
}
