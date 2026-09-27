/**
 * Component Preview Layout
 *
 * Minimal shell for isolated entry previews — no nav, footer, or announcements.
 * Lives outside the `(site)` route group so those never mount for this path.
 *
 * Layout: /[locale]/component/*
 */
import layoutStyles from "../locale-layout.module.css";

type ComponentPreviewLayoutProps = {
  children: React.ReactNode;
};

export default function ComponentPreviewLayout({ children }: ComponentPreviewLayoutProps) {
  return <main className={layoutStyles.main}>{children}</main>;
}
