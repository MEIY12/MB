"use client";

import Link from "next/link";
import { NavigationMenu as NavigationMenuPrimitive } from "radix-ui";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import { PhosphorIcon } from "@/components/ui/phosphor-icon";
import { cn } from "@/lib/utils";

import { PORTAL_NAVY } from "./portal-tokens";

/** Account profile control — matches comp: avatar + Welcome, Jordan */
export function PortalUserMenu() {
  return (
    <NavigationMenu viewport={false} className="flex">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuPrimitive.Trigger
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-slate-100"
            )}
          >
            <span
              className="flex size-9 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: PORTAL_NAVY }}
            >
              <PhosphorIcon name="User" size={18} weight="fill" />
            </span>
            <span className="hidden text-sm sm:inline" style={{ color: PORTAL_NAVY }}>
              Welcome, <span className="font-semibold">Jordan</span>
            </span>
            <PhosphorIcon name="CaretDown" size={12} className="text-slate-500" />
          </NavigationMenuPrimitive.Trigger>
          <NavigationMenuContent className="right-0 left-auto">
            <ul className="w-[220px] p-2">
              <li className="text-muted-foreground mb-2 border-b px-3 py-2 text-xs">
                Account # •••• 3847
              </li>
              {[
                { label: "Profile & alerts", href: "https://www.setf.com/login.aspx" },
                { label: "Paperless settings", href: "https://www.setf.com/login.aspx" },
                { label: "Help center", href: "https://www.setf.com/help-center" },
              ].map((item) => (
                <li key={item.label}>
                  <NavigationMenuLink asChild>
                    <Link
                      href={item.href}
                      className="hover:bg-accent block rounded-md px-3 py-2 text-sm transition-colors"
                    >
                      {item.label}
                    </Link>
                  </NavigationMenuLink>
                </li>
              ))}
              <li className="mt-2 border-t pt-2">
                <button
                  type="button"
                  className="text-destructive hover:bg-accent block w-full rounded-md px-3 py-2 text-left text-sm"
                >
                  Sign out
                </button>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
