/**
 * Root Layout
 */
import type { Metadata } from "next";
import { Geist_Mono, Public_Sans, Titillium_Web } from "next/font/google";
import { headers } from "next/headers";

import { DEFAULT_LOCALE } from "@/lib/contentful";
import { LOCALE_HEADER } from "@/proxy";

import "./globals.css";

const titillium = Titillium_Web({
  variable: "--font-macro-body",
  subsets: ["latin"],
  weight: ["300", "400", "600", "700"],
  display: "swap",
});

const publicSans = Public_Sans({
  variable: "--font-macro-nav",
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Banco Macro",
  description: "Banco Macro — demo en Contentful (project-kernel).",
  icons: { icon: "/macro-logo-header-blue.svg" },
};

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
        className={`${titillium.variable} ${publicSans.variable} ${geistMono.variable} min-h-screen antialiased`}
        style={{ margin: 0 }}
      >
        {children}
      </body>
    </html>
  );
}
