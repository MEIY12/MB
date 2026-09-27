/**
 * Robots.txt Configuration
 *
 * Generates robots.txt with sitemap URL from Contentful global settings.
 */
import type { MetadataRoute } from "next";

import { DEFAULT_SETTINGS_NAME, getSettingsByName } from "@/lib/contentful";
import type { TypeGlobalSettings } from "@/types/contentful";

export default async function robots(): Promise<MetadataRoute.Robots> {
  // 1. Fetch global settings to get the domain
  const settings = (await getSettingsByName(DEFAULT_SETTINGS_NAME)) as TypeGlobalSettings<
    undefined,
    string
  > | null;

  // 2. Extract domain (sitemap is only included if domain is set)
  const domain = settings?.fields?.domain;

  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    ...(domain && { sitemap: `${domain}/sitemap.xml` }),
  };
}
