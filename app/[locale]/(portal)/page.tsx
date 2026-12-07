import { redirect } from "next/navigation";

/** SETF portal dashboard lived here; Banco Macro demo uses the CMS home at /home. */
export default async function PortalRootRedirect({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}/home-page`);
}
