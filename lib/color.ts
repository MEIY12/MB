/**
 * Color Utilities
 *
 * Helper functions for color manipulation and accessibility calculations.
 * Includes WCAG-compliant contrast ratio calculations.
 */

// =============================================================================
// Types
// =============================================================================

export type RGB = {
  r: number;
  g: number;
  b: number;
};

// =============================================================================
// Color Parsing
// =============================================================================

/**
 * Parses a hex color string to RGB values.
 * Supports both 3-digit (#RGB) and 6-digit (#RRGGBB) formats.
 *
 * @example
 * ```ts
 * hexToRgb("#ff0000") // => { r: 255, g: 0, b: 0 }
 * hexToRgb("#f00") // => { r: 255, g: 0, b: 0 }
 * hexToRgb("invalid") // => null
 * ```
 */
export function hexToRgb(hex: string): RGB | null {
  const cleanHex = hex.replace(/^#/, "");

  let r: number, g: number, b: number;

  if (cleanHex.length === 3) {
    r = parseInt(cleanHex[0] + cleanHex[0], 16);
    g = parseInt(cleanHex[1] + cleanHex[1], 16);
    b = parseInt(cleanHex[2] + cleanHex[2], 16);
  } else if (cleanHex.length === 6) {
    r = parseInt(cleanHex.slice(0, 2), 16);
    g = parseInt(cleanHex.slice(2, 4), 16);
    b = parseInt(cleanHex.slice(4, 6), 16);
  } else {
    return null;
  }

  if (isNaN(r) || isNaN(g) || isNaN(b)) return null;

  return { r, g, b };
}

// =============================================================================
// WCAG Accessibility
// =============================================================================

/**
 * WCAG 2.1 relative luminance coefficients for sRGB color space.
 * These weights reflect human perception of color brightness.
 *
 * @see https://www.w3.org/WAI/GL/wiki/Relative_luminance
 */
const LUMINANCE_RED_COEFFICIENT = 0.2126;
const LUMINANCE_GREEN_COEFFICIENT = 0.7152;
const LUMINANCE_BLUE_COEFFICIENT = 0.0722;

/**
 * sRGB linearization threshold.
 * Colors below this value use linear scaling; above use gamma correction.
 */
const SRGB_LINEARIZATION_THRESHOLD = 0.03928;

/**
 * Calculates relative luminance of a color per WCAG 2.1 guidelines.
 * Used for calculating contrast ratios.
 *
 * @see https://www.w3.org/WAI/GL/wiki/Relative_luminance
 *
 * @example
 * ```ts
 * getRelativeLuminance(255, 255, 255) // => 1 (white)
 * getRelativeLuminance(0, 0, 0) // => 0 (black)
 * ```
 */
export function getRelativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const srgb = c / 255;
    return srgb <= SRGB_LINEARIZATION_THRESHOLD
      ? srgb / 12.92
      : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return (
    LUMINANCE_RED_COEFFICIENT * rs +
    LUMINANCE_GREEN_COEFFICIENT * gs +
    LUMINANCE_BLUE_COEFFICIENT * bs
  );
}

/**
 * Calculates WCAG contrast ratio between two luminance values.
 * Returns a ratio from 1:1 (no contrast) to 21:1 (black on white).
 *
 * WCAG requirements:
 * - AA normal text: 4.5:1
 * - AA large text: 3:1
 * - AAA normal text: 7:1
 * - AAA large text: 4.5:1
 *
 * @see https://www.w3.org/WAI/GL/wiki/Contrast_ratio
 *
 * @example
 * ```ts
 * getContrastRatio(1, 0) // => 21 (black on white)
 * getContrastRatio(0.5, 0.5) // => 1 (no contrast)
 * ```
 */
export function getContrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// =============================================================================
// Theme Detection
// =============================================================================

/**
 * Theme classification for a background color.
 * - "dark": Background requires light/white text for contrast
 * - "light": Background requires dark/black text for contrast
 */
export type BackgroundTheme = "dark" | "light";

/**
 * Determines whether a background color is "dark" or "light" based on WCAG contrast.
 * Use this to apply theme classes (e.g., `group dark` or `group light`) that
 * child elements can respond to via `group-[.dark]:` selectors.
 *
 * @param hexColor - Background color in hex format (#RGB or #RRGGBB)
 * @returns "dark" if white text is needed, "light" if black text is needed, undefined if invalid
 *
 * @example
 * ```ts
 * getBackgroundTheme("#000000") // => "dark" (needs white text)
 * getBackgroundTheme("#ffffff") // => "light" (needs black text)
 * getBackgroundTheme("#1770e5") // => "dark" (blue needs white text)
 * ```
 */
export function getBackgroundTheme(hexColor: string | undefined): BackgroundTheme | undefined {
  if (!hexColor) return undefined;

  const rgb = hexToRgb(hexColor);
  if (!rgb) return undefined;

  const bgLuminance = getRelativeLuminance(rgb.r, rgb.g, rgb.b);

  const contrastWithBlack = getContrastRatio(bgLuminance, 0);
  const contrastWithWhite = getContrastRatio(bgLuminance, 1);

  // If white text has better contrast, background is dark; otherwise it's light
  return contrastWithWhite > contrastWithBlack ? "dark" : "light";
}
