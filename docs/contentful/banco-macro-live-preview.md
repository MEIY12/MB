# Banco Macro — Live Preview & Inspector (from scratch)

This guide wires the **Banco Macro** home experience to Contentful live preview and inspector mode, using the same patterns as **project-kernel**. The Macro UI is custom (not `ComponentResolver`); preview hooks live under `components/macro-site/preview/`.

## Architecture

```text
Contentful "Open Preview"
  → GET /api/enable-draft (kernel: app/api/enable-draft/route.ts)
  → draftMode().enable() + redirect /en-US/home-page
  → app/[locale]/layout.tsx → LivePreviewProvider (SDK init, inspector + updates on)
  → home-page/page.tsx → getPageByPath(..., preview: true)  // CPA, include: 10
  → MacroLivePreviewShell → useMacroLivePage (one useContentfulLiveUpdates)
  → MacroHomePageView + useMacroInspect / usePreviewProps (manual data-contentful-* tags)
```

| Layer        | Kernel                                            | Banco Macro                                    |
| ------------ | ------------------------------------------------- | ---------------------------------------------- |
| Draft gate   | `draftMode()` in server pages                     | Same in `home-page/page.tsx`                   |
| SDK provider | `components/preview/live-preview-provider.tsx`    | Same (wraps all `/[locale]/*`)                 |
| Live updates | `useContentfulLiveUpdates` in `ComponentResolver` | `useMacroLivePage` in preview shell            |
| Inspector    | `usePreviewProps({ sys })`                        | `useMacroInspect(preview)` → `usePreviewProps` |
| Source maps  | Off in `lib/contentful/client.ts`                 | Off — manual tags required                     |

## 1. Environment

Copy `.env.example` → `.env`:

```bash
CONTENTFUL_SPACE_ID=
CONTENTFUL_ENVIRONMENT_ID=master
CONTENTFUL_PREVIEW_API_TOKEN=
CONTENTFUL_PREVIEW_SECRET=   # long random string; same in Contentful preview URLs
```

## 2. Contentful content preview URL

**Settings → Content preview** — add for content type **`uniquePage`**:

```text
https://YOUR-DOMAIN/api/enable-draft?ctype=uniquePage&slug=home-page&locale={locale}&secret=YOUR_SECRET&timeline={timeline}
```

Or use a slug template for every page:

```text
https://YOUR-DOMAIN/api/enable-draft?ctype=uniquePage&slug={entry.fields.slug}&locale={locale}&secret=YOUR_SECRET&timeline={timeline}
```

Local URLs:

```bash
bun run scripts/print-preview-urls.ts
```

Macro home entry uses slug **`home-page`**. Preview must land on **`/en-US/home-page`**, not `/home`.

`enable-draft` maps `uniquePage` slug `home-page` in `app/api/enable-draft/route.ts`.

## 3. App routes (already in BM repo)

| File                                       | Role                                       |
| ------------------------------------------ | ------------------------------------------ |
| `app/[locale]/layout.tsx`                  | `LivePreviewProvider` + space/env          |
| `app/[locale]/(site)/home-page/layout.tsx` | `MacroSiteShell` (stable chrome in iframe) |
| `app/[locale]/(site)/home-page/page.tsx`   | Server fetch + `MacroHomePageClient`       |

## 4. Client preview shell

```tsx
import { MacroLivePreviewShell } from "@/components/macro-site/preview";

<MacroLivePreviewShell pageEntry={pageEntry}>
  {({ page, layoutFingerprint, revisionFingerprint }) => (
    <MacroHomePageView
      page={page}
      layoutFingerprint={layoutFingerprint}
      revisionFingerprint={revisionFingerprint}
    />
  )}
</MacroLivePreviewShell>;
```

Implemented in `components/macro-site/macro-home-page-client.tsx`.

## 5. Inspector tagging (manual)

Until Content Source Maps coexist with personalization, tag every text/media field:

```tsx
import { useMacroInspect } from "@/components/macro-site/preview";

const { getProps } = useMacroInspect(entry.preview);
<h2 {...getProps("heading")}>{title}</h2>;
```

Rules (same as kernel `docs/contentful/content-preview.md`):

- Field id = Contentful **field API id** (`heading`, `body`, `media`, `items`, `link`, …).
- Tag the DOM node that shows the value.
- Button copy is on linked **`link`** entries (`label`); use `MacroCtaAnchor` or `useMacroInspect(cta.linkPreview)` for labels.
- `media` tags the entry’s single `media` field (hero uses it on desktop and mobile `<img>`).
- Draft only: `usePreviewProps` returns `{}` when draft mode is off.

Stable tags: `components/preview/stable-inspector-props.ts` + inspector toggle sync in `live-preview-provider.tsx`.

## 6. Seed Marco space content (all entries on `uniquePage`)

The marketing home must be wired in Contentful — not static JSON — for CPA preview and inspector.

```bash
bun run scripts/ensure-macro-home-assets.ts   # import images → mediaWrapper entries
bun run scripts/seed-macro-home-contentful.ts # banners, CTAs, collections, page refs
bun run scripts/audit-macro-home-contentful.ts
bun run scripts/audit-macro-home-inspector.ts
```

## 7. Verify locally

1. `bun run dev`
2. Open smoke URL (from `print-preview-urls.ts`) or Contentful preview on the home entry.
3. Confirm draft content (CPA).
4. Enable **Inspector** in the preview UI; click a hero title or card — editor focuses the field.
5. DevTools in iframe: `data-contentful-entry-id` + `data-contentful-field-id` on tagged nodes.

## 8. Troubleshooting

| Issue                        | Fix                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------- |
| Published content in preview | Pass `isPreview` from `draftMode()` into `getPageByPath`                      |
| Inspector dead               | Open via `/api/enable-draft`; add `{...getProps("fieldId")}`                  |
| Inspector flicker            | Do not double-call `ContentfulLivePreview.init()`; use stable inspector cache |
| Page layout jump             | Use `home-page/layout.tsx`; defer live subscribe (`use-macro-live-page.ts`)   |
| Wrong page                   | Preview slug `home-page` → route `/home-page`                                 |

## See also

- [Content Preview (kernel)](./content-preview.md)
- `scripts/setup-macro-home-page.ts` — ensure `uniquePage` entry exists
- `lib/macro-home/contentful-constants.ts` — home entry id `1BVtclOU8Zk3HKoy9hpoxB`
