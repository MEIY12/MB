"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Footer } from "@/components/footer";
import { useGlobalSettings } from "@/components/global-settings";
import { NavBar } from "@/components/nav-bar";
import { isMacroHomePath } from "@/lib/macro-home/content";

import { MacroSiteShell } from "./macro-site-shell";

type Props = {
  children: ReactNode;
};

/**
 * Hides kernel nav/footer on /home-page and shows Macro chrome instead.
 */
export function MacroPageShell({ children }: Props) {
  const pathname = usePathname() ?? "";
  const { settings } = useGlobalSettings();

  if (isMacroHomePath(pathname)) {
    return <MacroSiteShell>{children}</MacroSiteShell>;
  }

  return (
    <>
      <NavBar settings={settings} />
      <main>{children}</main>
      <Footer settings={settings} />
    </>
  );
}
