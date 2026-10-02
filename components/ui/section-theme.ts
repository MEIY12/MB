/**
 * Section Theme Variants
 *
 * Shared background theming for collection-style sections (`collection`,
 * `dynamicCollection`). Keeping it in one place is what guarantees the two
 * look identical for a given `theme` value.
 *
 * Every non-Default theme is a full-bleed band: a viewport-wide `::before`
 * sits behind the content, so the background spans edge to edge while the
 * content stays in the container.
 */
import { cva } from "class-variance-authority";

const fullBleedBand =
  "relative py-24 before:absolute before:inset-0 before:left-1/2 before:w-screen before:-translate-x-1/2 before:-z-10";

export const sectionVariants = cva("", {
  variants: {
    theme: {
      Default: "",
      // Fill lives on the pseudo-element only; also putting it on the wrapper
      // would double up the semi-transparent color behind the content.
      Subtle: `${fullBleedBand} before:bg-muted/40`,
      // `before:bg-inherit` picks up the wrapper's solid bg (the CTA accent
      // color overrides it inline in `collection`).
      Emphasized: `${fullBleedBand} bg-primary text-primary-foreground before:bg-inherit`,
    },
  },
  defaultVariants: {
    theme: "Default",
  },
});
