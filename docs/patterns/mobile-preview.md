# Mobile Preview

A phone-sized view of the same content at `/{locale}/mobile/*`, rendered inside an iPhone frame. Used in demos to show the same Contentful entries on web and mobile.

## How it works

| Piece        | Where                                   | Role                                                                                                                    |
| ------------ | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Route        | `app/[locale]/mobile/`                  | Layout (phone frame, announcements, tab bar) + one-line re-exports of each `(site)` page, so web and mobile can't drift |
| Render mode  | `lib/render-mode.tsx`                   | `RenderModeProvider value="mobile"` set by the mobile layout; `useRenderMode()` reads it                                |
| Registry     | `component-registry.ts`                 | In mobile mode, lookup is `mobile[layout]` → `layouts[layout]` → `mobile.generic` → `layouts.generic`                   |
| Path helpers | `lib/mobile-path.ts`                    | `toMobilePath` / `toWebPath` / `hasMobileView` / `hrefForChannel`                                                       |
| Links        | `components/ui/link.tsx`                | Use instead of `next/link` for content links; keeps hrefs inside `/mobile`                                              |
| Hotkeys      | `components/mobile/channel-hotkeys.tsx` | `1` = web, `2` = mobile. Ignored while typing or with modifier keys                                                     |
| Tab bar      | `components/mobile/mobile-tab-bar.tsx`  | Driven by `globalSettings.mobileNavigation` (max 5). Empty field = no tab bar                                           |
| Draft mode   | `app/api/enable-draft`                  | `&channel=mobile` redirects into `/mobile/...` when a twin exists                                                       |

The channel lives in the URL; there is no cookie or state.

## Making a component look different on mobile

Pick the lightest option that works.

1. **Nothing.** `--text-*` tokens are shrunk under `[data-render-mode="mobile"]` (`app/globals.css`, section 7), so existing `text-*` classes already get smaller.
2. **The `mobile:` variant.** `className="grid-cols-3 mobile:grid-cols-1 p-8 mobile:p-4"`. Applies only inside the phone frame and wins over `md:`/`lg:`.
3. **A `*.mobile.tsx` component** when the markup should differ. Add it to the config's `mobile` map; unlisted layouts fall back to web:

```ts
const blogPostConfig: ContentTypeRenderConfig<TypeBlogPostSkeleton> = {
  typename: "blogPost",
  layouts: { card: BlogPostCard /* … */ },
  mobile: { card: BlogPostCardMobile },
};
```

Keep `usePreviewProps` tags in mobile variants (same rule as web).

> **Gotcha:** `sm:`/`md:`/`lg:` follow the _browser window_, not the 390px frame, so on a desktop monitor they all match inside the phone. Pair them with `mobile:` wherever a layout must collapse.

## Adding a mobile route

Create `app/[locale]/mobile/<path>/page.tsx` with `export { default, generateMetadata } from "@/app/[locale]/(site)/<path>/page";`. Web-only prefixes (`/sitemap`, `/component`) are listed in `lib/mobile-path.ts`.

## Content model

`mobileNavigation` on `globalSettings` (max 5 `link` / `navigationItem` entries) ships in `setup/content-setup.json`. On an existing space, add the field by hand, then run `bun run generate:types`.

## Preview URLs

`setup-content-preview` creates "Localhost" and "Localhost Mobile" (same URLs + `&channel=mobile`).
