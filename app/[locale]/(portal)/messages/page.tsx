import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";

type Props = { params: Promise<{ locale: string }> };

export default async function MessagesPage({ params }: Props) {
  const { locale } = await params;
  return (
    <div className="space-y-6 p-4 pb-10 lg:p-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-[#1e3a5f]">Secure Messages</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Send questions and documents to our team without waiting on the phone. Most replies arrive
          within one to two business days.
        </p>
      </header>
      <Card className="max-w-2xl border-none shadow-md">
        <CardContent className="space-y-4 p-6">
          <div className="flex gap-3">
            <PhosphorIcon name="ShieldCheck" className="text-primary" size={32} weight="duotone" />
            <div>
              <p className="font-semibold text-[#1e3a5f]">2 unread messages</p>
              <p className="text-muted-foreground text-sm">
                Payment confirmation and lease-end options are waiting for you.
              </p>
            </div>
          </div>
          <Button asChild>
            <a href="https://www.setf.com/login.aspx">Open secure inbox</a>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/${locale}/help`}>Browse FAQs first</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
