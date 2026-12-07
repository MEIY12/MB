import raw from "./macro-home-content.json";

export type MacroHomeContent = typeof raw;

/** Verbatim structure captured from https://www.macro.com.ar/home-page */
export const macroHomeContent = raw as MacroHomeContent;

export const MACRO_HOME_SLUG = "home-page";

/** Header wordmark (blue on white). Source: macro.com.ar macrologoheader2025alternativo SVG, fills adjusted for light nav. */
export const MACRO_HEADER_LOGO_SRC = "/macro-logo-header-blue.svg";
export const MACRO_HEADER_LOGO_ALT = "Banco Macro";

export function isMacroHomePath(pathname: string): boolean {
  return /\/home-page\/?$/.test(pathname);
}
