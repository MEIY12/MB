/**
 * Channel Hotkeys
 *
 * Press `1` for the web site, `2` for the mobile preview. The channel lives in
 * the URL (`/mobile` prefix), so switching is just navigating to the
 * counterpart path — query params (`?timeline=`, …) are carried across.
 * Routes with no mobile twin (sitemap, component preview) ignore `2`.
 *
 * Plain digit keys are safe because the handler ignores key presses while the
 * user is typing in an input / textarea / select / contenteditable, and
 * anything with a modifier key held (so browser shortcuts like Cmd+1 still work).
 *
 * Mounted once in `app/[locale]/layout.tsx`. Renders nothing.
 */

"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { hasMobileView, splitLocale, toMobilePath, toWebPath } from "@/lib/mobile-path";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

export function ChannelHotkeys() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.repeat) return;
      if (isTypingTarget(event.target)) return;
      // event.code (not key) so it works with any keyboard layout, incl. the numpad row.
      if (event.code !== "Digit1" && event.code !== "Digit2") return;

      const { locale, rest } = splitLocale(pathname);
      if (!hasMobileView(rest)) return;

      const nextRest = event.code === "Digit2" ? toMobilePath(rest) : toWebPath(rest);
      if (nextRest === rest) return;

      event.preventDefault();
      const nextPath = `/${locale}${nextRest === "/" ? "" : nextRest}`;
      router.push(nextPath + window.location.search);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pathname, router]);

  return null;
}
