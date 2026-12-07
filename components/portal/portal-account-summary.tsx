import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";

const tiles = [
  {
    title: "Next payment",
    value: "$412.50",
    meta: "Due Jan 2, 2026",
    icon: "CalendarCheck" as const,
    href: "https://www.setf.com/login.aspx",
  },
  {
    title: "Remaining balance",
    value: "$18,240.12",
    meta: "2024 Toyota Camry LE",
    icon: "Car" as const,
    href: "/",
  },
  {
    title: "Unread messages",
    value: "2",
    meta: "Secure inbox",
    icon: "EnvelopeSimple" as const,
    href: "https://www.setf.com/login.aspx",
  },
  {
    title: "Autopay",
    value: "On",
    meta: "Chase ····4821",
    icon: "Repeat" as const,
    href: "https://www.setf.com/login.aspx",
  },
];

/** Dashboard-style account cards shown under the portal header. */
export function PortalAccountSummary() {
  return (
    <section className="border-border border-b bg-[#f4f4f4] py-6">
      <div className="container space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-primary text-sm font-semibold tracking-wide uppercase">My account</p>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Welcome back, Jordan
            </h1>
            <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
              Manage your Toyota financing online — statements, payments, preferences, and alerts.
            </p>
          </div>
          <Link
            href="https://www.setf.com/login.aspx"
            className="bg-primary text-primary-foreground hover:bg-primary-hover inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors"
          >
            <PhosphorIcon name="CurrencyDollar" size={18} weight="bold" />
            Make a payment
          </Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map((tile) => (
            <li key={tile.title}>
              <Card className="h-full shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{tile.title}</CardTitle>
                  <PhosphorIcon name={tile.icon} size={20} className="text-primary" />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold">{tile.value}</p>
                  <p className="text-muted-foreground mt-1 text-xs">{tile.meta}</p>
                  <Link
                    href={tile.href}
                    className="text-primary mt-2 inline-block text-xs font-medium hover:underline"
                  >
                    View details
                  </Link>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
