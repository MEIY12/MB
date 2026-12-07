import Link from "next/link";

import { SETF_PORTAL_IMAGES } from "./portal-assets";
import { PortalIcon, type PortalIconName } from "./portal-icon";

const QUICK_LINKS: { label: string; href: string; icon: PortalIconName }[] = [
  { label: "Make a payment", href: "payments", icon: "CreditCard" },
  { label: "Auto Pay", href: "auto-pay", icon: "ArrowsClockwise" },
  { label: "Statements", href: "statements", icon: "FileText" },
  { label: "Go paperless", href: "alerts", icon: "Leaf" },
  { label: "Payoff quote", href: "payments", icon: "CurrencyCircleDollar" },
  { label: "Alerts", href: "alerts", icon: "Bell" },
  { label: "My profile", href: "account", icon: "User" },
  { label: "End of term", href: "account", icon: "Car" },
];

const ACTIVITY = [
  { date: "Nov 15, 2026", description: "Online payment", status: "Posted", amount: "$512.48" },
  { date: "Oct 15, 2026", description: "Online payment", status: "Posted", amount: "$512.48" },
  { date: "Sep 14, 2026", description: "Online payment", status: "Posted", amount: "$512.48" },
] as const;

const ALERTS = [
  { text: "Your November statement is ready to view.", date: "Dec 1", unread: true },
  { text: "Add a mobile number to get payment reminders by text.", date: "Nov 28", unread: true },
  { text: "Payment received. Thank you.", date: "Nov 15", unread: false },
] as const;

const FAQ = [
  "What is a payoff quote?",
  "Can I change my due date?",
  "How do I update my insurance?",
] as const;

function Img({
  src,
  alt,
  width,
  height,
  className,
}: {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={width} height={height} className={className} decoding="async" />
  );
}

export function SetfDashboard({ locale }: { locale: string }) {
  const path = (segment: string) => (segment ? `/${locale}/${segment}` : `/${locale}`);

  return (
    <div className="setf-dashboard">
      <div
        className="setf-hero"
        style={
          {
            ["--setf-hero-image" as string]: `url(${SETF_PORTAL_IMAGES.hero})`,
          } as React.CSSProperties
        }
      >
        <div className="setf-hero__shade" aria-hidden />
        <div className="setf-wrap setf-hero__copy">
          <span className="setf-hero__badge">TOYOTATHON IS ON</span>
          <h1 className="setf-hero__title">Your next adventure starts here.</h1>
          <p className="setf-hero__lead">
            As a valued customer, see year-end offers on new Toyota models at your local dealer.
          </p>
          <div className="setf-hero__cta">
            <a href="https://www.setf.com/" className="setf-btn setf-btn--red setf-btn--pill">
              View offers
            </a>
            <a href="https://www.setf.com/" className="setf-btn setf-btn--outline setf-btn--pill">
              Find my dealer
            </a>
          </div>
        </div>
      </div>

      <div className="setf-wrap setf-greeting">
        <div className="setf-greeting__card">
          <div>
            <h2 className="setf-greeting__title">Good morning, Jordan</h2>
            <p className="setf-greeting__meta">Last signed in Dec 3, 2026 at 7:42 PM</p>
          </div>
          <button type="button" className="setf-greeting__vehicle">
            <Img src={SETF_PORTAL_IMAGES.vehicleThumb} alt="" width={52} height={36} />
            <span>
              2023 RAV4 XLE <span className="setf-muted">•</span> Acct ••••4821
            </span>
            <PortalIcon name="CaretDown" size={14} />
          </button>
        </div>
      </div>

      <div className="setf-wrap setf-content">
        <div className="setf-summary">
          <article className="setf-card">
            <p className="setf-eyebrow">Next payment</p>
            <p className="setf-amount">$512.48</p>
            <p className="setf-meta">Due Dec 15, 2026 • 11 days</p>
            <div className="setf-card__row">
              <Link href={path("payments")} className="setf-btn setf-btn--red">
                Make a payment
              </Link>
              <Link href={path("payments")} className="setf-btn setf-btn--ghost">
                Schedule
              </Link>
            </div>
            <div className="setf-autopay">
              <span>Auto Pay is off</span>
              <Link href={path("auto-pay")}>Turn on &gt;</Link>
            </div>
          </article>

          <article className="setf-card">
            <p className="setf-eyebrow">Loan balance</p>
            <p className="setf-amount">$18,240.16</p>
            <div className="setf-progress">
              <span style={{ width: "48.33%" }} />
            </div>
            <p className="setf-meta">29 of 60 payments made</p>
            <dl className="setf-kv">
              <div>
                <dt>APR</dt>
                <dd>4.99%</dd>
              </div>
              <div>
                <dt>Final payment</dt>
                <dd>Jul 15, 2029</dd>
              </div>
            </dl>
            <Link href={path("payments")} className="setf-link">
              Get a payoff quote &gt;
            </Link>
          </article>

          <article className="setf-card">
            <div className="setf-vehicle-photo">
              <Img
                src={SETF_PORTAL_IMAGES.vehicleCard}
                alt="2023 Toyota RAV4 XLE"
                className="setf-vehicle-photo__img"
              />
            </div>
            <p className="setf-vehicle-name">2023 Toyota RAV4 XLE</p>
            <p className="setf-meta">Silver Sky Metallic</p>
            <dl className="setf-kv">
              <div>
                <dt>VIN</dt>
                <dd>••••••7H21</dd>
              </div>
              <div>
                <dt>Contract</dt>
                <dd>Retail installment</dd>
              </div>
            </dl>
          </article>
        </div>

        <div className="setf-quick">
          {QUICK_LINKS.map((item) => (
            <Link key={item.label} href={path(item.href)} className="setf-quick__item">
              <PortalIcon name={item.icon} size={26} />
              {item.label}
            </Link>
          ))}
        </div>

        <div className="setf-lower">
          <div className="setf-lower__grid">
            <article className="setf-panel">
              <p className="setf-eyebrow">Recent activity</p>
              <table className="setf-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {ACTIVITY.map((row) => (
                    <tr key={row.date}>
                      <td>{row.date}</td>
                      <td>{row.description}</td>
                      <td>
                        <span className="setf-tag setf-tag--ok">{row.status}</span>
                      </td>
                      <td>
                        <strong>{row.amount}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Link href={path("payment-history")} className="setf-link">
                View payment history &gt;
              </Link>

              <p className="setf-eyebrow setf-eyebrow--gap">Alerts and messages</p>
              <ul className="setf-alerts">
                {ALERTS.map((a) => (
                  <li key={a.text} data-unread={a.unread ? true : undefined}>
                    <span className="setf-alerts__dot" />
                    <span>{a.text}</span>
                    <time>{a.date}</time>
                  </li>
                ))}
              </ul>
              <Link href={path("messages")} className="setf-link">
                View all messages &gt;
              </Link>
            </article>

            <article className="setf-panel setf-panel--flush">
              <div className="setf-help-photo">
                <Img src={SETF_PORTAL_IMAGES.helpAutopay} alt="" className="setf-help-photo__img" />
              </div>
              <div className="setf-panel__pad">
                <p className="setf-eyebrow setf-eyebrow--red">Help for you</p>
                <h3 className="setf-h3">Never miss a payment with Auto Pay</h3>
                <p className="setf-body">
                  Set it once. We draft your payment on the date you choose.
                </p>
                <ol className="setf-steps">
                  <li>Choose account</li>
                  <li>Pick date</li>
                  <li>Review and save</li>
                </ol>
                <Link href={path("auto-pay")} className="setf-btn setf-btn--red setf-btn--pill">
                  Set up Auto Pay
                </Link>
              </div>
              <ul className="setf-faq">
                {FAQ.map((q) => (
                  <li key={q}>
                    <Link href={path("help")}>{q}</Link>
                    <PortalIcon name="CaretRight" size={14} />
                  </li>
                ))}
              </ul>
              <div className="setf-helpful">
                <span>Was this helpful?</span>
                <div>
                  <button type="button">Yes</button>
                  <button type="button">No</button>
                </div>
              </div>
            </article>

            <article className="setf-panel setf-panel--split">
              <Img
                src={SETF_PORTAL_IMAGES.tradeIn}
                alt=""
                width={220}
                height={220}
                className="setf-panel__thumb"
              />
              <div className="setf-panel__pad">
                <p className="setf-eyebrow setf-eyebrow--red">Planning ahead</p>
                <h3 className="setf-h3">
                  Growing family? Your next Toyota could be closer than you think.
                </h3>
                <p className="setf-body">
                  See your trade-in options and what to expect when your contract ends.
                </p>
                <Link href={path("account")} className="setf-btn setf-btn--ghost setf-btn--dark">
                  Explore my options
                </Link>
              </div>
            </article>

            <article className="setf-panel setf-panel--flush">
              <div className="setf-dealer-photo">
                <Img src={SETF_PORTAL_IMAGES.dealer} alt="" className="setf-dealer-photo__img" />
              </div>
              <div className="setf-panel__pad">
                <p className="setf-eyebrow">My dealer</p>
                <h3 className="setf-h3">Toyota of Anytown</h3>
                <p className="setf-body setf-dealer-meta">
                  1200 Coastal Hwy, Anytown, FL
                  <span className="setf-stars" aria-label="5 stars">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <PortalIcon key={i} name="Star" size={14} weight="fill" />
                    ))}
                  </span>
                </p>
                <div className="setf-card__row">
                  <a href="https://www.setf.com/" className="setf-btn setf-btn--red">
                    Schedule service
                  </a>
                  <Link href={path("help")} className="setf-btn setf-btn--ghost setf-btn--dark">
                    Call dealer
                  </Link>
                </div>
              </div>
            </article>
          </div>

          <div className="setf-estatements">
            <PortalIcon name="Leaf" size={28} weight="fill" />
            <div>
              <p className="setf-estatements__title">Go paperless with eStatements</p>
              <p className="setf-body">Get statements faster, securely, all in one place.</p>
            </div>
            <Link href={path("alerts")} className="setf-btn setf-btn--red setf-btn--pill">
              Turn on eStatements
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
