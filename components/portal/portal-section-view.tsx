import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";

type PortalSectionViewProps = {
  locale: string;
  title: string;
  intro: string;
  links: { label: string; href: string; description: string }[];
};

/** Lightweight self-service hub for secondary portal routes. */
export function PortalSectionView({ locale, title, intro, links }: PortalSectionViewProps) {
  return (
    <div className="space-y-6 p-4 pb-10 lg:p-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-[#1e3a5f]">{title}</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">{intro}</p>
      </header>
      <ul className="grid max-w-3xl gap-4">
        {links.map((link) => (
          <li key={link.label}>
            <Card className="border-none shadow-sm">
              <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-[#1e3a5f]">{link.label}</p>
                  <p className="text-muted-foreground text-sm">{link.description}</p>
                </div>
                <Button variant="outline" asChild>
                  <Link href={link.href.startsWith("http") ? link.href : `/${locale}/${link.href}`}>
                    Continue
                    <PhosphorIcon name="ArrowRight" size={16} />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground text-sm">
        Prefer self-service?{" "}
        <Link href={`/${locale}/help`} className="text-primary font-medium hover:underline">
          Visit Help & Support
        </Link>{" "}
        for FAQs and secure messaging.
      </p>
    </div>
  );
}
