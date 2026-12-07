/**
 * Next.js Configuration
 *
 * Configures image optimization for Contentful assets via a custom loader.
 * See docs/patterns/image-handling.md for usage in components.
 */
import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Keeps Turbopack from walking up to ~/ and picking stray lockfiles (dev overlay noise).
  turbopack: {
    root: projectRoot,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.ctfassets.net",
      },
      {
        protocol: "https",
        hostname: "www.macro.com.ar",
        pathname: "/imagen/**",
      },
      {
        protocol: "https",
        hostname: "uytmxqkbzorxznluvhpe.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
    loader: "custom",
    loaderFile: "./lib/contentful/imageLoader.ts",
    qualities: [25, 50, 75, 95],
    // Smaller deviceSizes than Next.js defaults for mobile image delivery
    deviceSizes: [384, 480, 640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
};

export default nextConfig;
