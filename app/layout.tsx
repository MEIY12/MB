/**
 * Root Layout
 *
 * The top-level layout that wraps the entire application.
 * Sets up fonts and global styles. Derives `<html lang>` from the locale
 * prefix set by proxy.ts via the x-locale request header.
 *
 * Layout: /* (all routes)
 */
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";

import { DEFAULT_LOCALE } from "@/lib/contentful";
import { LOCALE_HEADER } from "@/proxy";

import "./globals.css";

// =============================================================================
// Font Configuration
// =============================================================================

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// =============================================================================
// Metadata
// =============================================================================

export const metadata: Metadata = {
  title: "Project Kernel | Contentful",
  description: "A project kernel for building with Contentful and Next.js",
};

// =============================================================================
// Layout Component
// =============================================================================

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headersList = await headers();
  const locale = headersList.get(LOCALE_HEADER) ?? DEFAULT_LOCALE;

  return (
    <html lang={locale}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} flex min-h-screen flex-col antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
