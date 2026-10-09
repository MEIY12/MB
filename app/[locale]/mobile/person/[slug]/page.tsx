/**
 * Mobile route: /[locale]/mobile/person/[slug]
 *
 * Re-exports the web page so web and mobile can't drift. The mobile layout
 * (`mobile/layout.tsx`) switches the render mode, which swaps in mobile component variants.
 */
export { default, generateMetadata } from "@/app/[locale]/(site)/person/[slug]/page";
