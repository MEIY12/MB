/**
 * One-time idempotent setup: SETF customer portal content in this space.
 * Run: bun run scripts/setup-setf-portal.ts
 */
import { doc, patchEntry, ref, upsertEntry } from "../.claude/skills/xerox-page/lib/cma";

const GLOBAL_SETTINGS_ID = "4f6rYZZMLyEUDslQdlKpgG";
const HOME_PAGE_ID = "1BVtclOU8Zk3HKoy9hpoxB";
const SITE_NAME = "Southeast Toyota Finance";

const icon = (name: string, componentName: string) => ({
  name,
  weight: "regular",
  position: "start",
  componentName,
});

async function main() {
  await upsertEntry("setf-link-payments", "link", {
    internalName: "SETF – Make a Payment",
    label: "Make a Payment",
    urlTarget: "https://www.setf.com/login.aspx",
    icon: icon("currency-dollar", "CurrencyDollar"),
  });
  await upsertEntry("setf-link-statements", "link", {
    internalName: "SETF – Statements",
    label: "Statements & Documents",
    urlTarget: "https://www.setf.com/login.aspx",
    icon: icon("file-text", "FileText"),
  });
  await upsertEntry("setf-link-messages", "link", {
    internalName: "SETF – Secure Messages",
    label: "Secure Messages",
    urlTarget: "https://www.setf.com/login.aspx",
    icon: icon("chat-circle", "ChatCircle"),
  });
  await upsertEntry("setf-link-help", "link", {
    internalName: "SETF – Help Center",
    label: "Help Center",
    urlTarget: "https://www.setf.com/help-center",
    icon: icon("question", "Question"),
  });
  await upsertEntry("setf-link-profile", "link", {
    internalName: "SETF – Profile",
    label: "Profile & Alerts",
    urlTarget: "https://www.setf.com/login.aspx",
    icon: icon("user", "User"),
  });
  await upsertEntry("setf-link-contact", "link", {
    internalName: "SETF – Contact",
    label: "Contact Customer Care",
    urlTarget: "https://www.setf.com/contact-us",
    icon: icon("phone", "Phone"),
  });

  await upsertEntry("setf-nav-overview", "navigationItem", {
    internalName: "SETF Nav – Account Overview",
    label: "Account Overview",
    target: ref(HOME_PAGE_ID),
    icon: icon("house", "House"),
  });
  await upsertEntry("setf-nav-payments", "navigationItem", {
    internalName: "SETF Nav – Payments",
    label: "Payments",
    target: ref("setf-link-payments"),
    icon: icon("currency-dollar", "CurrencyDollar"),
  });
  await upsertEntry("setf-nav-statements", "navigationItem", {
    internalName: "SETF Nav – Statements",
    label: "Statements",
    target: ref("setf-link-statements"),
    icon: icon("file-text", "FileText"),
  });
  await upsertEntry("setf-nav-messages", "navigationItem", {
    internalName: "SETF Nav – Messages",
    label: "Messages",
    target: ref("setf-link-messages"),
    icon: icon("chat-circle", "ChatCircle"),
    tag: "New",
  });
  await upsertEntry("setf-nav-help", "navigationItem", {
    internalName: "SETF Nav – Help",
    label: "Help",
    target: ref("setf-link-help"),
    icon: icon("question", "Question"),
  });

  await upsertEntry("setf-alert-toyotathon", "alert", {
    internalName: "SETF – Toyotathon promo",
    heading: "Toyotathon is on!",
    type: "Informational",
    message: doc(
      "Explore limited-time Toyota financing offers. Questions? Call 1.888.688.1166 Mon–Fri, 8am–6pm ET."
    ),
  });

  await patchEntry(GLOBAL_SETTINGS_ID, {
    siteName: SITE_NAME,
    domain: "https://www.setf.com/",
    primaryNavigation: [
      ref("setf-nav-overview"),
      ref("setf-nav-payments"),
      ref("setf-nav-statements"),
      ref("setf-nav-messages"),
      ref("setf-nav-help"),
    ],
    secondaryNavigation: [
      ref("setf-link-profile"),
      ref("setf-link-contact"),
      ref("setf-link-help"),
    ],
    announcement: [ref("setf-alert-toyotathon")],
  });

  await patchEntry(HOME_PAGE_ID, {
    title: "Account Overview",
    internalName: "SETF – Account Overview (home)",
  });

  console.log(`\n✓ SETF portal content ready. siteName="${SITE_NAME}"\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
