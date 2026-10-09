/**
 * Link Component
 *
 * Drop-in replacement for `next/link` that keeps visitors inside the mobile
 * preview: on `/[locale]/mobile/*`, internal hrefs like `/blog/x` are rewritten
 * to `/mobile/blog/x` (when that route has a mobile twin). On the web channel
 * it renders exactly like `next/link`.
 *
 * Use this instead of `next/link` for any link to content. That is how hrefs
 * from `resolveEntryUrl` / `buildUrlFromEntry` stay on the right channel without
 * each component knowing about mobile. (Nav bar, footer and sitemap are web-only
 * and still use `next/link`.)
 */

"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

import { hrefForChannel } from "@/lib/mobile-path";

export function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const pathname = usePathname();
  return (
    <NextLink href={typeof href === "string" ? hrefForChannel(href, pathname) : href} {...props} />
  );
}
