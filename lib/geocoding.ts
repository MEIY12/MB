/**
 * Geocoding Utilities
 *
 * Functions for converting coordinates to addresses using OpenStreetMap Nominatim.
 * Free to use with rate limiting (1 request/second) and attribution requirement.
 *
 * Call this only from server code (route `resolveExtraProps`, Server Components).
 * Do not call from client components — pass the result via `extraProps` instead.
 *
 * Rate-limit strategy (stacked):
 * 1. React `cache()` — dedupes identical lat/lon within a single request
 * 2. Next.js fetch `revalidate: 86400` — caches successful responses for 24 hours
 * 3. In-process queue — serializes live Nominatim calls to ≤1 request/second
 */
import { cache } from "react";

// =============================================================================
// Types
// =============================================================================

interface NominatimResponse {
  display_name: string;
  address: {
    house_number?: string;
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    postcode?: string;
    country?: string;
    country_code?: string;
  };
}

export interface GeocodedAddress {
  /** Full formatted address */
  formatted: string;
  /** Street address (number + road) */
  street?: string;
  /** City, town, or village */
  city?: string;
  /** State or region */
  state?: string;
  /** Postal/ZIP code */
  postcode?: string;
  /** Country name */
  country?: string;
}

// =============================================================================
// Nominatim rate limiting (1 request/second)
// =============================================================================

/** Nominatim usage policy: max 1 request per second */
const MIN_REQUEST_INTERVAL_MS = 1000;

/** Chains requests so concurrent reverseGeocode calls never exceed 1/sec */
let rateLimitChain: Promise<void> = Promise.resolve();
let lastRequestAt = 0;

/**
 * Runs `fn` after waiting long enough to stay under Nominatim's 1 req/sec limit.
 * Concurrent callers queue behind each other; Next.js cache hits still go through
 * this gate but return instantly from the Data Cache without a live OSM call.
 */
function withNominatimRateLimit<T>(fn: () => Promise<T>): Promise<T> {
  const run = rateLimitChain.then(async () => {
    const waitMs = Math.max(0, MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt));
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    lastRequestAt = Date.now();
    return fn();
  });

  // Keep the chain alive even if this call fails
  rateLimitChain = run.then(
    () => undefined,
    () => undefined
  );

  return run;
}

// =============================================================================
// Geocoding Functions
// =============================================================================

/**
 * Converts latitude/longitude coordinates to a human-readable address.
 * Uses OpenStreetMap Nominatim API (free, no API key required).
 *
 * Wrapped in React's cache() for dedup within a single page load.
 * Wire this from slug routes via `resolveExtraProps` — see locations/[slug]/page.tsx.
 *
 * @example
 * ```ts
 * const address = await reverseGeocode(40.7128, -74.0060);
 * // => { formatted: "New York City Hall, New York, NY 10007, USA", city: "New York", ... }
 * ```
 */
export const reverseGeocode = cache(
  async (lat: number, lon: number): Promise<GeocodedAddress | null> => {
    // Use AbortController with 3 second timeout to fail fast
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    try {
      const response = await withNominatimRateLimit(() =>
        fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`,
          {
            headers: {
              // Nominatim requires a valid User-Agent identifying the app
              "User-Agent": "ProjectKernel/1.0 (project-kernel)",
            },
            // Cache for 24 hours since addresses don't change often
            next: { revalidate: 86400 },
            signal: controller.signal,
          }
        )
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        console.error(`Geocoding failed with status ${response.status}`);
        return null;
      }

      const data: NominatimResponse = await response.json();

      const { address } = data;
      const city = address.city || address.town || address.village;
      const street = [address.house_number, address.road].filter(Boolean).join(" ");

      // Build a cleaner formatted address
      const parts = [street, city, address.state, address.postcode, address.country].filter(
        Boolean
      );

      return {
        formatted: parts.join(", ") || data.display_name,
        street: street || undefined,
        city,
        state: address.state,
        postcode: address.postcode,
        country: address.country,
      };
    } catch (error) {
      clearTimeout(timeoutId);
      // Only log non-abort errors to reduce noise
      if (error instanceof Error && error.name !== "AbortError") {
        console.error("Geocoding error:", error);
      }
      return null;
    }
  }
);

/**
 * Formats a geocoded address for display.
 * Returns a shorter version suitable for cards and compact displays.
 *
 * @example
 * ```ts
 * const short = formatShortAddress(address);
 * // => "New York, NY"
 * ```
 */
export function formatShortAddress(address: GeocodedAddress | null): string {
  if (!address) return "";

  const { city, state, country } = address;

  // Prefer city + state for US addresses
  if (city && state) {
    return `${city}, ${state}`;
  }

  // Fall back to city + country
  if (city && country) {
    return `${city}, ${country}`;
  }

  // Last resort: use formatted address
  return address.formatted;
}
