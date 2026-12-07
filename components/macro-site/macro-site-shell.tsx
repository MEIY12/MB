import type { ReactNode } from "react";

import "@/app/styles/macro-home.css";

import { MacroFooter } from "./macro-footer";
import { MacroHeader } from "./macro-header";

type Props = {
  children: ReactNode;
};

export function MacroSiteShell({ children }: Props) {
  return (
    <div className="macro-site-root">
      <MacroHeader />
      <main className="macro-main">{children}</main>
      <MacroFooter />
    </div>
  );
}
