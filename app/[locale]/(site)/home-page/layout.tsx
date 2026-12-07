import { MacroSiteShell } from "@/components/macro-site/macro-site-shell";

/** Macro chrome is fixed for this route (avoids kernel nav/footer flash in live preview). */
export default function MacroHomeLayout({ children }: { children: React.ReactNode }) {
  return <MacroSiteShell>{children}</MacroSiteShell>;
}
