import Image from "next/image";
import Link from "next/link";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";

import { HelpSupportSearch } from "./help-support-search";
import { SETF_ASSETS } from "./portal-assets";
import { PORTAL_LINK_BLUE, PORTAL_NAVY, PORTAL_RED } from "./portal-tokens";

const QUICK_ACTIONS = [
  { title: "Browse FAQs", icon: "Question" as const, href: "#faqs" },
  {
    title: "Account Resources",
    icon: "BookOpen" as const,
    href: "https://www.setf.com/help-center",
  },
  { title: "Send a Message", icon: "EnvelopeSimple" as const, href: "messages" },
  { title: "Contact Us", icon: "Phone" as const, href: "https://www.setf.com/contact-us" },
  { title: "Vehicle Support", icon: "Car" as const, href: "https://www.setf.com/help-center" },
];

const FAQ_ITEMS = [
  {
    q: "How do I make a payment?",
    a: "Go to Make a Payment in the left menu or use the payment button on your dashboard. You can pay from a bank account or debit card, schedule a date, or enroll in Auto Pay.",
  },
  {
    q: "When will my payment be due?",
    a: "Your due date is shown on your dashboard, in Statements & Documents, and on each monthly statement. Turn on Alerts & Preferences for email or text reminders.",
  },
  {
    q: "How do I enroll in Auto Pay?",
    a: "Select Auto Pay in the sidebar, choose your funding account, and confirm. You can update or cancel anytime before the next scheduled withdrawal.",
  },
  {
    q: "Where can I find my monthly statement?",
    a: "Open Statements & Documents to view or download current and prior statements. You can also enroll in paperless delivery under Alerts & Preferences.",
  },
  {
    q: "What happens when my lease ends?",
    a: "About 90 days before lease-end, review your options in Account Details: return, purchase, or lease a new Toyota. Visit End of Lease on setf.com for step-by-step guidance.",
  },
];

function resolveHref(locale: string, href: string) {
  if (href.startsWith("http") || href.startsWith("#")) return href;
  return `/${locale}/${href}`;
}

export function HelpSupportView({ locale }: { locale: string }) {
  const messagesHref = `/${locale}/messages`;

  return (
    <div className="pb-8">
      <article className="cta-with-bg-image cta-with-bg-image--light">
        <Image
          src={SETF_ASSETS.homepageHero}
          alt=""
          fill
          priority
          className="cta-with-bg-image__image"
          sizes="100vw"
        />
        <div className="cta-with-bg-image__cta">
          <h1 className="cta-with-bg-image__heading">Help & Support</h1>
          <p className="cta-with-bg-image__rtf">
            We&apos;re here to help. Find answers, get support, or contact us.
          </p>
          <HelpSupportSearch />
        </div>
      </article>

      <div className="mx-auto grid max-w-[1200px] gap-6 px-6 pt-6 lg:px-8 xl:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {QUICK_ACTIONS.map((action) => {
              const href =
                action.title === "Send a Message" ? messagesHref : resolveHref(locale, action.href);
              return (
                <li key={action.title}>
                  <Link
                    href={href}
                    className="group flex h-full items-center gap-3 rounded-lg bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: `${PORTAL_LINK_BLUE}18`, color: PORTAL_LINK_BLUE }}
                    >
                      <PhosphorIcon name={action.icon} size={22} weight="duotone" />
                    </span>
                    <span
                      className="min-w-0 flex-1 text-sm leading-snug font-semibold"
                      style={{ color: PORTAL_NAVY }}
                    >
                      {action.title}
                    </span>
                    <PhosphorIcon
                      name="CaretRight"
                      size={16}
                      className="shrink-0 text-slate-400 group-hover:text-slate-600"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>

          <section id="faqs" className="overflow-hidden rounded-lg bg-white shadow-sm">
            <div
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-white"
              style={{ backgroundColor: PORTAL_NAVY }}
            >
              <h2 className="text-lg font-semibold">Frequently Asked Questions</h2>
              <a
                href="https://www.setf.com/help-center"
                className="text-sm font-medium text-white/95 underline-offset-2 hover:underline"
              >
                View all FAQs
              </a>
            </div>
            <Accordion type="single" collapsible className="px-2">
              {FAQ_ITEMS.map((item, i) => (
                <AccordionItem key={item.q} value={`faq-${i}`} className="border-slate-200 px-3">
                  <AccordionTrigger
                    className="py-4 text-left text-[15px] font-medium hover:no-underline"
                    style={{ color: PORTAL_NAVY }}
                  >
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 text-sm leading-relaxed text-slate-600">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-lg bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold" style={{ color: PORTAL_NAVY }}>
              Need More Help?
            </h2>
            <p
              className="mt-3 text-2xl font-semibold tracking-tight"
              style={{ color: PORTAL_NAVY }}
            >
              1-888-688-1166
            </p>
            <p className="text-muted-foreground mt-1 text-sm">Mon–Fri, 8am–6pm ET</p>
            <Button
              className="mt-5 h-11 w-full text-base font-semibold text-white hover:opacity-95"
              style={{ backgroundColor: PORTAL_RED }}
              asChild
            >
              <a href="https://www.setf.com/contact-us">Contact Us</a>
            </Button>
          </div>

          <div className="rounded-lg bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold" style={{ color: PORTAL_NAVY }}>
              Helpful Resources
            </h2>
            <div className="mt-4 flex gap-3">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-slate-100">
                <Image
                  src={SETF_ASSETS.homepageHero}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="64px"
                />
              </div>
              <div className="min-w-0">
                <p className="font-semibold" style={{ color: PORTAL_NAVY }}>
                  Payment Guide
                </p>
                <p className="text-muted-foreground text-xs">Step-by-step payment help</p>
                <a
                  href="https://www.setf.com/help-center"
                  className="mt-1 inline-block text-sm font-semibold hover:underline"
                  style={{ color: PORTAL_LINK_BLUE }}
                >
                  Download PDF
                </a>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
