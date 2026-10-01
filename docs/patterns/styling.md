# Styling and Theming

This document explains how styling works in this project, including design tokens, color calculations, and CSS customization.

## Overview

This project uses:

- **Tailwind CSS 4** for utility-first styling
- **CSS Custom Properties** for design tokens
- **OKLCH color space** for perceptually uniform colors
- **WCAG-compliant** color contrast calculations

## File Structure

```
app/
  globals.css              # Main stylesheet - design tokens defined here
  styles/
    theme-bridge.css       # Registers tokens with Tailwind (@theme)
    prose-theming.css      # Typography plugin customizations
lib/
  color.ts                 # Color utility functions
```

## Design Tokens

Design tokens are defined in `app/globals.css` using CSS custom properties. This is the **single source of truth** for colors.

### Light Mode Tokens (`:root`)

```css
:root {
  /* Base radius for rounded corners */
  --radius: 0.65rem;

  /* Neutral colors - referenced by other variables */
  --neutral-light: oklch(0.985 0 0);
  --neutral-dark: oklch(0.141 0.005 285.823);

  /* Page backgrounds */
  --background: oklch(1 0 0);
  --foreground: var(--neutral-dark);

  /* Primary brand color */
  --primary: #1770e5;
  --primary-hover: #125dc0;
  --primary-foreground: oklch(0.97 0.014 254.604);

  /* Secondary, muted, accent... */
}
```

### Dark Mode Tokens (`.dark`)

```css
.dark {
  --background: var(--neutral-dark);
  --foreground: var(--neutral-light);

  /* Primary stays the same hue, lighter hover */
  --primary: #1770e5;
  --primary-hover: #4090f5;

  /* Borders become semi-transparent */
  --border: oklch(1 0 0 / 10%);
}
```

## OKLCH Color Space

This project uses [OKLCH](https://oklch.com/) for color definitions:

```css
oklch(lightness chroma hue)
```

- **Lightness**: 0 (black) to 1 (white)
- **Chroma**: 0 (gray) to ~0.4 (vivid)
- **Hue**: 0-360 degrees on the color wheel

### Why OKLCH?

OKLCH is perceptually uniform, meaning:

- Colors with the same lightness value look equally bright
- Adjusting lightness produces predictable results
- Better for accessible color palettes

```css
/* These have the same perceived brightness */
--chart-1: oklch(0.809 0.105 251.813); /* Blue */
--chart-2: oklch(0.809 0.18 150); /* Green */
```

## Using Design Tokens

Tokens are consumed via Tailwind utilities:

```tsx
// These use the design tokens automatically
<div className="bg-background text-foreground">
  <button className="bg-primary text-primary-foreground hover:bg-primary-hover">Click me</button>
</div>
```

### Available Token Classes

| Token                  | Tailwind Class               | Description          |
| ---------------------- | ---------------------------- | -------------------- |
| `--background`         | `bg-background`              | Page background      |
| `--foreground`         | `text-foreground`            | Default text color   |
| `--primary`            | `bg-primary`, `text-primary` | Brand color          |
| `--primary-foreground` | `text-primary-foreground`    | Text on primary bg   |
| `--muted`              | `bg-muted`                   | Subtle backgrounds   |
| `--muted-foreground`   | `text-muted-foreground`      | Subtle text          |
| `--border`             | `border-border`              | Default border color |
| `--card`               | `bg-card`                    | Card backgrounds     |
| `--destructive`        | `bg-destructive`             | Error/danger states  |

## Color Calculations (`lib/color.ts`)

The project includes WCAG-compliant color utilities for accessibility.

### Background Theme Detection

Determine if a background needs light or dark text:

```typescript
import { getBackgroundTheme } from "@/lib/color";

getBackgroundTheme("#000000"); // => "dark" (needs white text)
getBackgroundTheme("#ffffff"); // => "light" (needs black text)
getBackgroundTheme("#1770e5"); // => "dark" (blue needs white text)
```

### How It Works

The function calculates contrast ratios against both black and white text:

```typescript
export function getBackgroundTheme(hexColor: string): BackgroundTheme | undefined {
  const rgb = hexToRgb(hexColor);
  if (!rgb) return undefined;

  const bgLuminance = getRelativeLuminance(rgb.r, rgb.g, rgb.b);

  const contrastWithBlack = getContrastRatio(bgLuminance, 0);
  const contrastWithWhite = getContrastRatio(bgLuminance, 1);

  // If white text has better contrast, background is dark
  return contrastWithWhite > contrastWithBlack ? "dark" : "light";
}
```

### WCAG Contrast Requirements

| Level | Normal Text | Large Text |
| ----- | ----------- | ---------- |
| AA    | 4.5:1       | 3:1        |
| AAA   | 7:1         | 4.5:1      |

### Using in Components with the Group Pattern

The preferred approach uses Tailwind's `group` class combined with the theme class. This allows child elements to adapt their styling using `group-[.dark]:` and `group-[.light]:` selectors.

```tsx
import { getBackgroundTheme } from "@/lib/color";
import { cn } from "@/lib/utils";

function Section({ backgroundColor, children }) {
  const themeClass = getBackgroundTheme(backgroundColor);

  return (
    <section
      className={cn("group p-8", themeClass)} // "group dark" or "group light"
      style={{ backgroundColor }}
    >
      {children}
    </section>
  );
}
```

Child elements can then use `group-[.dark]:` selectors to adapt:

```tsx
// Inside the Section component above
<h1 className="text-black group-[.dark]:text-white">
  Heading adapts to background
</h1>

<p className="text-gray-600 group-[.dark]:text-gray-200">
  Paragraph also adapts
</p>
```

### Real-World Example

From `components/call-to-action/call-to-action-hero.tsx`:

```tsx
export function CallToActionHero({ fields }: CallToActionHeroProps) {
  // Extract accent color from the image and determine theme
  const accentColorHex = extractMediaAccentColor(editorialThumbnail);
  const themeClass = getBackgroundTheme(accentColorHex);

  return (
    <header
      className={cn("group relative", themeClass)}
      style={accentColorHex ? { backgroundColor: accentColorHex } : undefined}
    >
      {/* Children can now use group-[.dark]: selectors */}
      <h1 className="text-4xl font-bold group-[.dark]:text-white">{heading}</h1>
    </header>
  );
}
```

### Why This Pattern?

1. **Cascading control**: The parent determines the theme, children respond to it
2. **No prop drilling**: Children don't need a `theme` prop passed down
3. **Composable**: Any child component can respond to the theme context
4. **CSS-only**: No JavaScript needed in child components to check the theme

### Available Color Functions

```typescript
import {
  // WCAG contrast ratio
  getBackgroundTheme,
  // "dark" or "light"
  // WCAG luminance calculation
  getContrastRatio,
  // Parse hex to RGB
  getRelativeLuminance,
  hexToRgb,
} from "@/lib/color";

// Parse hex color
hexToRgb("#ff0000");
// => { r: 255, g: 0, b: 0 }

// Calculate luminance (0-1)
getRelativeLuminance(255, 255, 255);
// => 1 (white)

// Calculate contrast ratio (1-21)
getContrastRatio(1, 0);
// => 21 (maximum contrast: white on black)
```

## Customizing the Theme

### Changing Brand Colors

Edit the `--primary` values in `globals.css`:

```css
:root {
  --primary: #your-brand-color;
  --primary-hover: #your-hover-color;
}

.dark {
  --primary: #your-brand-color;
  --primary-hover: #lighter-for-dark-mode;
}
```

### Adding New Tokens

1. Define the token in `:root` and `.dark`:

```css
:root {
  --success: oklch(0.6 0.2 140);
  --success-foreground: oklch(0.98 0 0);
}

.dark {
  --success: oklch(0.7 0.2 140);
}
```

2. Register with Tailwind in `theme-bridge.css`:

```css
@theme {
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
}
```

3. Use in components:

```tsx
<div className="bg-success text-success-foreground">Success!</div>
```

## Component-Level Styling

### The `cn()` Function

Always use `cn()` for combining classes:

```typescript
import { cn } from "@/lib/utils";

<div className={cn("rounded-lg border p-4", className)} />
```

### Variant Components (`cva`)

Components with multiple visual variants (`Button`, `Badge`) use [`cva`](https://cva.style/docs) (class-variance-authority) instead of manual conditionals. See `components/ui/button.tsx`:

```typescript
const buttonVariants = cva("inline-flex items-center justify-center rounded-md ...", {
  variants: {
    variant: {
      default: "bg-primary text-primary-foreground hover:bg-primary/90",
      outline: "border bg-background hover:bg-accent",
      ghost: "hover:bg-accent hover:text-accent-foreground",
      // ...
    },
    size: {
      default: "h-9 px-4 py-2",
      sm: "h-8 rounded-md px-3",
      // ...
    },
  },
  defaultVariants: { variant: "default", size: "default" },
});
```

To change what a variant looks like, edit its class string in the `variants` object — don't add new conditional branches elsewhere. To add a new variant (e.g. a `"success"` button), add a key under `variant` with its own classes, referencing design tokens (`bg-success`, not hardcoded colors) so it stays theme-aware.

### Prose/Typography

Rich text content uses the Tailwind Typography plugin:

```css
.prose {
  /* Custom table styling */
  table {
    @apply border-border border-separate rounded-lg border;
  }
  thead {
    @apply bg-primary text-primary-foreground;
  }

  /* Alternating row colors */
  tr:nth-child(odd) {
    @apply bg-muted/50;
  }
}
```

## Dark Mode

Dark mode is activated by adding the `.dark` class to an ancestor element.

### Applying Dark Mode

```tsx
// Full page dark mode
<html className="dark">

// Section-level dark mode
<section className="dark bg-background text-foreground">
  {/* This section and children use dark mode */}
</section>
```

### Dark Mode Utilities

Tailwind's `dark:` variant works with our custom properties:

```tsx
<div className="bg-card dark:bg-card">{/* Automatically uses light or dark token value */}</div>
```

## Container Customization

The container class is customized:

```css
@utility container {
  @apply mx-auto px-4;

  /* Nested containers don't add extra padding */
  .container {
    @apply px-0;
  }
}
```

## Best Practices

### Use Semantic Token Names

```tsx
// Good - uses semantic tokens
<div className="bg-muted text-muted-foreground">

// Avoid - hardcoded colors
<div className="bg-gray-100 text-gray-600">
```

### Let Tokens Handle Dark Mode

```tsx
// Good - token handles light/dark
<div className="border-border">

// Avoid - manual dark mode
<div className="border-gray-200 dark:border-gray-700">
```

### Check Contrast for Dynamic Colors

```tsx
// When using dynamic background colors
function DynamicSection({ bgColor, children }) {
  const theme = getBackgroundTheme(bgColor);

  return (
    <section style={{ backgroundColor: bgColor }}>
      <div className={theme === "dark" ? "text-white" : "text-black"}>{children}</div>
    </section>
  );
}
```

## Common Pitfalls

### Forgetting Dark Mode Tokens

If you add a new token, add it to both `:root` and `.dark`:

```css
/* Wrong - no dark mode support */
:root {
  --custom-color: #123456;
}

/* Correct */
:root {
  --custom-color: #123456;
}
.dark {
  --custom-color: #654321;
}
```

### Hardcoding Colors

```tsx
// Wrong - won't respect theme
<div style={{ color: "#333" }}>

// Correct - uses theme
<div className="text-foreground">
```

## Next Steps

- [Component Overview](../components/overview.md) - How components use styling
- [Utilities](./utilities.md) - The `cn()` function and other helpers
