import Link from "next/link";

import { PORTAL_DASHBOARD_ASSETS } from "./portal-assets";
import { PortalIcon } from "./portal-icon";
import { PortalStaticImage } from "./portal-static-image";

const RECENT_ACTIVITY = [
  { date: "Nov 15, 2026", description: "Online payment", status: "Posted", amount: "$512.48" },
  { date: "Oct 15, 2026", description: "Online payment", status: "Posted", amount: "$512.48" },
  { date: "Sep 14, 2026", description: "Online payment", status: "Posted", amount: "$512.48" },
] as const;

const ALERTS = [
  { text: "Your November statement is ready to view.", date: "Dec 1", unread: true },
  { text: "Add a mobile number to get payment reminders by text.", date: "Nov 28", unread: true },
  { text: "Payment received. Thank you.", date: "Nov 15", unread: false },
] as const;

const FAQ_ITEMS = [
  "What is a payoff quote?",
  "Can I change my due date?",
  "How do I update my insurance?",
] as const;

export function DashboardLowerSection({ locale }: { locale: string }) {
  return (
    <div className="dashboard-lower" aria-label="Account activity and resources">
      <div className="dashboard-lower__grid">
        <article className="dash-lower-card dash-lower-card--activity">
          <p className="dash-lower__eyebrow">Recent activity</p>
          <div className="activity-table-wrap">
            <table className="activity-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {RECENT_ACTIVITY.map((row) => (
                  <tr key={row.date}>
                    <td>{row.date}</td>
                    <td>{row.description}</td>
                    <td>
                      <span className="status-pill status-pill--posted">{row.status}</span>
                    </td>
                    <td className="activity-table__amount">{row.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link href={`/${locale}/payment-history`} className="dash-lower__link">
            View payment history &gt;
          </Link>

          <p className="dash-lower__eyebrow dash-lower__eyebrow--spaced">Alerts and messages</p>
          <ul className="alert-list">
            {ALERTS.map((item) => (
              <li
                key={`${item.date}-${item.text}`}
                className={item.unread ? "is-unread" : undefined}
              >
                <span className="alert-list__dot" aria-hidden />
                <span className="alert-list__text">{item.text}</span>
                <span className="alert-list__date">{item.date}</span>
              </li>
            ))}
          </ul>
          <Link href={`/${locale}/messages`} className="dash-lower__link">
            View all messages &gt;
          </Link>
        </article>

        <article className="dash-lower-card dash-lower-card--help">
          <div className="help-promo__image-wrap">
            <PortalStaticImage
              src={PORTAL_DASHBOARD_ASSETS.helpAutopay}
              alt=""
              fill
              className="help-promo__image"
            />
          </div>
          <div className="help-promo__body">
            <p className="dash-lower__eyebrow dash-lower__eyebrow--red">Help for you</p>
            <h3 className="help-promo__title">Never miss a payment with Auto Pay</h3>
            <p className="help-promo__lede">
              Set it once. We draft your payment on the date you choose.
            </p>
            <ol className="help-promo__steps">
              <li>Choose account</li>
              <li>Pick date</li>
              <li>Review and save</li>
            </ol>
            <Link href={`/${locale}/auto-pay`} className="btn-portal-primary help-promo__cta">
              Set up Auto Pay
            </Link>
          </div>
          <ul className="faq-links">
            {FAQ_ITEMS.map((q) => (
              <li key={q}>
                <Link href={`/${locale}/help`}>{q}</Link>
                <PortalIcon name="CaretRight" size={14} />
              </li>
            ))}
          </ul>
          <div className="helpful-row">
            <span>Was this helpful?</span>
            <div className="helpful-row__actions">
              <button type="button">Yes</button>
              <button type="button">No</button>
            </div>
          </div>
        </article>

        <article className="dash-lower-card planning-card">
          <div className="planning-card__media">
            <PortalStaticImage
              src={PORTAL_DASHBOARD_ASSETS.tradeIn}
              alt=""
              width={220}
              height={220}
              className="planning-card__image"
            />
          </div>
          <div className="planning-card__content">
            <p className="dash-lower__eyebrow dash-lower__eyebrow--red">Planning ahead</p>
            <h3 className="planning-card__title">
              Growing family? Your next Toyota could be closer than you think.
            </h3>
            <p className="planning-card__copy">
              See your trade-in options and what to expect when your contract ends.
            </p>
            <Link href={`/${locale}/account`} className="btn-dash-secondary planning-card__btn">
              Explore my options
            </Link>
          </div>
        </article>

        <article className="dash-lower-card dealer-card">
          <div className="dealer-card__image-wrap">
            <PortalStaticImage
              src={PORTAL_DASHBOARD_ASSETS.dealer}
              alt="Toyota dealership"
              fill
              className="dealer-card__image"
            />
          </div>
          <div className="dealer-card__body">
            <p className="dash-lower__eyebrow">My dealer</p>
            <h3 className="dealer-card__title">Toyota of Anytown</h3>
            <p className="dealer-card__meta">
              <span>1200 Coastal Hwy, Anytown, FL</span>
              <span className="dealer-card__stars" aria-label="5 out of 5 stars">
                <PortalIcon name="Star" size={14} weight="fill" />
                <PortalIcon name="Star" size={14} weight="fill" />
                <PortalIcon name="Star" size={14} weight="fill" />
                <PortalIcon name="Star" size={14} weight="fill" />
                <PortalIcon name="Star" size={14} weight="fill" />
              </span>
            </p>
            <div className="dealer-card__actions">
              <a href="https://www.setf.com/" className="btn-dash-pay">
                Schedule service
              </a>
              <Link href={`/${locale}/help`} className="btn-dash-secondary">
                Call dealer
              </Link>
            </div>
          </div>
        </article>
      </div>

      <div className="estatements-banner">
        <PortalIcon name="Leaf" size={28} className="estatements-banner__icon" weight="fill" />
        <div className="estatements-banner__text">
          <p className="estatements-banner__title">Go paperless with eStatements</p>
          <p className="estatements-banner__sub">
            Get statements faster, securely, all in one place.
          </p>
        </div>
        <Link href={`/${locale}/alerts`} className="btn-portal-primary estatements-banner__cta">
          Turn on eStatements
        </Link>
      </div>
    </div>
  );
}
