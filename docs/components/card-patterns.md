# Card Patterns

This guide covers the card layouts used across content types. Pick the layout that matches your intent — each maps to a `layoutType` on `ComponentResolver`.

## Quick Reference

| `layoutType`    | Intent                                                | Composition                         | File                   |
| --------------- | ----------------------------------------------------- | ----------------------------------- | ---------------------- |
| **`generic`**   | Same look for every content type (mixed grids / hubs) | `CardLink` + `CardThumbnail`        | `*-generic-card.tsx`   |
| **`card`**      | Type-specific card, no description                    | `Card` + `CardFooter`               | `*-card.tsx`           |
| **`hero`**      | Embedded CMS hero field / Stack promo                 | Two-column promo band               | `*-hero.tsx`           |
| **`editorial`** | 50/50 promo card (carousels use this)                 | `Card` responsive grid + CTA button | `*-editorial-card.tsx` |
| **`page`**      | Full reading experience (own-page chrome)             | Header band + body                  | `{name}.tsx`           |

---

## 1. Generic card (`layoutType="generic"`)

Uniform, clickable card tile. Use when a collection mixes content types and everything should share one visual language.

```tsx
import type { Entry } from "contentful";

import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { CardDescription, CardHeader, CardThumbnail, CardTitle } from "@/components/ui/card";
import { CardLink } from "@/components/ui/card-link";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";

export function MyGenericCard(props: MyProps) {
  const { fields, className } = props;
  const { title, editorialThumbnail, teaser } = fields;

  return (
    <CardLink
      href={resolveEntryUrl(props as Entry)}
      className={cn("pt-0", className)}
      data-component="my-component"
      data-variant="generic"
    >
      {editorialThumbnail && (
        <CardThumbnail>
          <ComponentResolver data={editorialThumbnail} />
        </CardThumbnail>
      )}
      <CardHeader className="h-fit @lg:my-auto @lg:py-4">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{teaser}</CardDescription>
      </CardHeader>
    </CardLink>
  );
}
```

**Key points:**

- Use `CardLink` instead of `Card` (provides hover effects and link wrapper) — no explicit button needed, the entire card is clickable
- Use `className="pt-0"` to remove top padding when a thumbnail is present
- Pass reference fields (like `editorialThumbnail`) straight through `ComponentResolver` rather than extracting a URL — it dispatches to `MediaWrapper` automatically

**Examples:** `BlogPostGenericCard`, `CaseStudyGenericCard`, `EventGenericCard`, `PersonGenericCard`

---

## 2. Typed card (`layoutType="card"`)

Type-specific card chrome, no description — just image, title, and a footer action. Use when the collection is homogeneous or you want each type to read as itself.

```tsx
import type { Entry } from "contentful";
import Link from "next/link";

import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";

export function MyCard(props: MyProps) {
  const { fields, className } = props;
  const { title, editorialThumbnail } = fields;

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn("h-full", className)}
        data-component="my-component"
        data-variant="card"
      >
        {editorialThumbnail && (
          <CardThumbnail className="rounded-lg">
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardContent className="p-0">
          <CardHeader className="p-0">
            <CardTitle>{title}</CardTitle>
          </CardHeader>
          <CardFooter className="mt-auto p-0">
            <Button variant="default" size="responsive" asChild>
              <Link href={resolveEntryUrl(props as Entry)}>Read More</Link>
            </Button>
          </CardFooter>
        </CardContent>
      </Card>
    </div>
  );
}
```

**Key points:**

- Use `variant="simple"` on `Card` (removes borders, shadows, padding)
- Wrap in `<div className="@container">` so `size="responsive"` and any `@lg:` classes have a container to respond to
- Use `size="responsive"` on `Button` for container-query responsive sizing

**Examples:** `BlogPostCard`, `EventCard`, `PersonCard`, `LocationCard`, `CaseStudyCard`

---

## 3. Hero (`layoutType="hero"`)

Embedded promo for unique-page / content-hub CMS `hero` fields and curated Stack / Alternating Stack layouts. This is **not** the same as `page` (own-page chrome) — it's a smaller, embeddable promo band.

```tsx
import type { Entry } from "contentful";
import Link from "next/link";

import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";

export function MyHero(props: MyProps) {
  const { fields, className } = props;
  const { title, editorialThumbnail } = fields;

  return (
    <div
      className={cn("grid grid-cols-1 gap-8 md:grid-cols-2 md:items-center", className)}
      data-component="my-component"
      data-variant="hero"
    >
      {editorialThumbnail && (
        <div className="relative aspect-video overflow-hidden rounded-lg *:absolute *:inset-0 *:h-full">
          <ComponentResolver data={editorialThumbnail} />
        </div>
      )}
      <div>
        <h3 className="mb-3 text-2xl font-bold">{title}</h3>
        <Button asChild>
          <Link href={resolveEntryUrl(props as Entry)}>Read More</Link>
        </Button>
      </div>
    </div>
  );
}
```

**Examples:** `BlogPostHero`, `CaseStudyHero`, `CallToActionHero`, `LocationHero`, `PersonHero`

---

## 4. Editorial (`layoutType="editorial"`)

50/50 responsive promo card with a CTA button. Carousels always resolve items to `editorial`. Accepts a `layout?: "Left" | "Right"` prop so Alternating Stack collections can flip the thumbnail side per item.

```tsx
import type { Entry } from "contentful";
import Link from "next/link";

import { ComponentResolver, type TypedEntry, type WithClassName } from "@/components/rendering";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardThumbnail,
  CardTitle,
} from "@/components/ui/card";
import { resolveEntryUrl } from "@/lib/contentful";
import { cn } from "@/lib/utils";

type MyEditorialCardProps = MyProps & { layout?: "Left" | "Right" };

export function MyEditorialCard(props: MyEditorialCardProps) {
  const { fields, className, layout = "Right" } = props;
  const { title, teaser, editorialThumbnail } = fields;

  return (
    <div className="@container container h-full">
      <Card
        variant="simple"
        className={cn(
          "grid grid-cols-1 grid-rows-[auto_1fr] @lg:grid-cols-2 @lg:grid-rows-1",
          className
        )}
        data-component="my-component"
        data-variant="editorial"
      >
        {editorialThumbnail && (
          <CardThumbnail className={cn(layout === "Left" && "@lg:order-2")}>
            <ComponentResolver data={editorialThumbnail} />
          </CardThumbnail>
        )}
        <CardHeader className="h-fit @lg:my-auto @lg:py-4">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{teaser}</CardDescription>
          <Button variant="default" size="responsive" asChild>
            <Link href={resolveEntryUrl(props as Entry)}>Read More</Link>
          </Button>
        </CardHeader>
      </Card>
    </div>
  );
}
```

**Key points:**

- Wrap in `<div className="@container">` for container queries
- Use grid classes: `grid-cols-1 @lg:grid-cols-2`
- Use `@lg:order-2` on `CardThumbnail` (conditioned on the `layout` prop) to flip the image side at large sizes
- Use `h-fit @lg:my-auto @lg:py-4` on `CardHeader` to center content vertically

**Examples:** `BlogPostEditorialCard`, `CaseStudyEditorialCard`, `CallToActionEditorialCard`, `ContentHubEditorialCard`

---

## Card Sub-Component Reference

| Component         | Purpose                  | Common Overrides           |
| ----------------- | ------------------------ | -------------------------- |
| `Card`            | Container                | `variant="simple"`         |
| `CardThumbnail`   | Image container          | `className="rounded-lg"`   |
| `CardHeader`      | Title + description area | `className="p-0"`          |
| `CardTitle`       | Main title               | `className="@lg:text-3xl"` |
| `CardDescription` | Secondary text           | —                          |
| `CardFooter`      | Actions area             | `className="mt-auto p-0"`  |
| `CardAction`      | Top-right action slot    | —                          |
| `CardContent`     | Generic content area     | —                          |
| `CardLink`        | Clickable card wrapper   | `className="pt-0"`         |

---

## Button Sizes in Cards

Use the `responsive` size for buttons in cards — it grows at the `@lg` container breakpoint:

```tsx
<Button size="responsive">View More</Button>
```

---

## Next Steps

- [Component Overview](./overview.md) — How components are organized
- [Adding Components](./adding-components.md) — Step-by-step guide
- [Layouts](./layouts.md) — How to arrange collections
