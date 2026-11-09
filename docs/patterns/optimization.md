# Optimization (Personalization + Analytics)

This document explains how Contentful's Optimization SDK (`@contentful/optimization-react-web`) is wired into this project, and why forking this seed for a new demo requires no changes to make personalization and analytics work on new content types or components.

## Overview

The Optimization SDK provides two things once mounted in the browser:

- **Analytics** — automatic view/click/hover tracking on rendered entries, independent of whether they have any personalization configured
- **Personalization** — swapping a baseline entry for an audience-targeted variant, driven by Contentful's `nt_experience` content model

Both are wired into `ComponentResolver` — the single place every Contentful entry passes through to become a React component (see [Component Overview](../components/overview.md)). Because of that, **any component registered the normal way (via `components/rendering/configs/`) gets both features automatically.** There is nothing to opt in per content type, and nothing to change when this project is forked into a new demo.

This is a deliberate extension of the existing "ComponentResolver as a central integration point" pattern described in [Component Overview](../components/overview.md#componentresolver-as-a-central-integration-point) — the same reasoning that already applies to live preview and error boundaries.

## Environment Setup

```bash
# .env
ENABLE_CONTENTFUL_P13N=true
CONTENTFUL_SPACE_ID=your-space-id
CONTENTFUL_ENVIRONMENT_ID=your-environment-id
```

| Variable                    | Description                                                                                  |
| --------------------------- | -------------------------------------------------------------------------------------------- |
| `ENABLE_CONTENTFUL_P13N`    | Feature flag. Everything below is a no-op unless this is exactly `"true"`.                   |
| `CONTENTFUL_SPACE_ID`       | The Optimization SDK's `spaceId` config value — the same Contentful space ID used elsewhere. |
| `CONTENTFUL_ENVIRONMENT_ID` | The Optimization SDK's environment slug — the same Contentful environment ID used elsewhere. |

`getP13nClientId()`/`getP13nEnvironmentId()` (`lib/contentful/env.ts`) now delegate to `getSpaceId()`/`getEnvironment()` — the Optimization SDK reuses the main Contentful space/environment credentials instead of separate ones.

This is a client-only setup: the SDK resolves variants and fires analytics in the browser, after hydration. There is no server-side/edge preflight call, so there's no middleware, cookie handling, or SSR-specific code to maintain — this trades a brief flash of baseline content on first paint for a much smaller integration surface, which is the right tradeoff for a demo seed. If a specific demo needs SSR-personalized first paint, see the [`@contentful/optimization` SSR guide](https://www.contentful.com/developers/docs/personalization/optimization-sdk/) before adding `@contentful/optimization-nextjs`.

## How It Works

```
app/[locale]/layout.tsx
  │  reads isP13nEnabled() / getP13nClientId() / getP13nEnvironmentId()
  │  server-side, passes them as props (see "Why props, not env reads" below)
  ▼
OptimizationProvider (components/optimization/)
  │  if disabled: renders `children` unchanged (true no-op)
  │  if enabled: mounts OptimizationRoot + NextAppAutoPageTracker,
  │              sets P13nEnabledContext to `true`
  ▼
ComponentResolver (components/rendering/component-resolver.tsx)
  │  always renders OptimizedEntryWrapper — no per-call-site env check needed
  ▼
OptimizedEntryWrapper (components/optimization/)
  │  reads useIsP13nEnabled()
  │  if disabled: calls children(data) directly — the original entry, untouched
  │  if enabled: renders the SDK's <OptimizedEntry baselineEntry={data}>,
  │              which resolves to the audience-matched variant (or baseline)
  ▼
Component (from the registry — Alert, BlogPost, Quote, whatever you build)
```

### Why the wrapper always renders

Analytics tracking (`data-ctfl-*` attributes, view/click/hover events) is a property of the SDK's `<OptimizedEntry>` wrapper itself — it applies whether or not the entry has any `nt_experiences` configured. So every entry needs to pass through the wrapper to get analytics, not just personalized ones. `OptimizedEntryWrapper` exists specifically so `ComponentResolver` can render it unconditionally: the SDK's `<OptimizedEntry>` throws if rendered without an `OptimizationRoot` ancestor, so the wrapper checks `useIsP13nEnabled()` first and falls through to a plain render when the feature is off, keeping that check in one place instead of scattered across every `ComponentResolver` call site.

### Why props, not env reads

`OptimizationProvider` takes `isEnabled`/`spaceId`/`environmentId` as props computed by the Server Component layout, rather than reading `process.env` itself inside the `"use client"` provider. Only `NEXT_PUBLIC_*`-prefixed env vars are inlined into the browser bundle — a plain `process.env.ENABLE_CONTENTFUL_P13N` read inside a client component sees the real value during SSR (the server has full `process.env`) but `undefined` once that same code runs in the browser after hydration, producing a tree mismatch and a hydration error. This is the same reason `LivePreviewProvider` takes `isEnabled` as a prop instead of calling `draftMode()` itself — see [Content Preview → Draft Mode in Client Components](../contentful/content-preview.md#draft-mode-in-client-components) for the parallel case.

## Merge Tags in Rich Text

Merge tags render visitor-specific text inline (e.g. "Welcome, {firstName}") from a Contentful `nt_mergetag` entry embedded in a Rich Text field. `components/rich-text/rich-text.tsx` special-cases this content type inside its `INLINES.EMBEDDED_ENTRY` renderer, ahead of the normal `ComponentResolver` fallback:

```tsx
[INLINES.EMBEDDED_ENTRY]: (node) => {
  const entry = node.data.target;

  if (isMergeTagEntry(entry)) {
    if (!isP13nEnabled) {
      return <>{entry.fields.nt_fallback}</>;
    }
    return <MergeTag entry={entry} />;
  }

  return <ComponentResolver data={entry} layoutType="inline-block" />;
},
```

Everything else embedded inline in rich text still routes through `ComponentResolver` as normal — `nt_mergetag` is the one content type rich text handles directly, because its rendering (resolve a profile value, or fall back to static text) doesn't fit the registry's "content type → component" model.

`isMergeTagEntry` (from `@contentful/optimization-react-web/api-schemas`, re-exported from `@contentful/optimization-core/api-schemas`) is the SDK's own type guard — it validates both the content type id (`sys.contentType.sys.id === "nt_mergetag"`) and the entry's `fields` shape via a Zod schema, and narrows `entry` to the real `MergeTagEntry` type. Prefer it over a hand-rolled `entry.sys.contentType.sys.id === "nt_mergetag"` check, since it also catches a malformed `nt_mergetag` entry rather than assuming the fields are well-formed.

Import both `isMergeTagEntry` and the `MergeTagEntry` type from the `/api-schemas` subpath specifically — not `/core-sdk`. The SDK's own type declarations list both under the main `@contentful/optimization-core` entry point too, but that's a declaration-bundling artifact that isn't mirrored in the compiled runtime module, so importing from anywhere but `/api-schemas` fails at runtime with "Export isMergeTagEntry doesn't exist in target module" despite typechecking cleanly.

`MergeTag` (`components/optimization/merge-tag.tsx`) wraps the SDK's `useMergeTagResolver()` hook. **The new `@contentful/optimization` SDK does not ship a ready-made `<MergeTag>` component** — the older `@ninetailed/experience.js-react` SDK did, but the new SDK only exposes the resolver primitive (`getMergeTagValue(entry)`) and expects the consuming app to build its own render wrapper, which is what this component is. It takes a real `MergeTagEntry` (narrowed by `isMergeTagEntry`, not a synthetic `{id, fallback}` object) because the SDK validates the argument against that same schema.

## Preview Panel

`@contentful/optimization-web-preview-panel` mounts a Lit-based Web Component (`<ctfl-opt-preview-panel>`) that lets editors browse configured audiences/experiences and override which variant renders, without needing live Experience API traffic data first. It's gated to **draft mode only** — the SDK's own docs call it a development/staging tool, not something to ship to production visitors, and this project's existing signal for "an editor is looking at this" is draft mode (the same gate the rest of the preview tooling uses), not a separate build flag.

```
app/[locale]/layout.tsx
  │  showPreviewPanel = isP13nEnabled() && draftMode().isEnabled
  │  if true: fetches nt_audience/nt_experience via getOptimizationPreviewEntries()
  ▼
OptimizationProvider (components/optimization/)
  │  renders <PreviewPanel> inside OptimizationRoot, alongside children,
  │  only when showPreviewPanel && previewEntries are both present
  ▼
PreviewPanel (components/optimization/preview-panel.tsx)
  │  useEffect: dynamically imports attachOptimizationPreviewPanel
  │              and calls it with { entries: { audiences, experiences } }
  ▼
<ctfl-opt-preview-panel> appended to document.body by the SDK
```

Two implementation details worth knowing if you touch this code:

- **The fetch is skipped entirely outside draft mode.** `app/[locale]/layout.tsx` only calls `getOptimizationPreviewEntries()` when `showPreviewPanel` is true, so published-mode page loads pay no extra Contentful API cost for a panel they'll never render.
- **The dynamic `import()` inside `PreviewPanel`'s `useEffect`** keeps the panel's Lit-based dependency graph out of the bundle that ships for the common case (draft mode off) — it's only fetched by the browser once the component actually mounts.

`getOptimizationPreviewEntries()` (`lib/contentful/queries.ts`) fetches the raw `EntryCollection` for each content type (not just `.items`), so the SDK's `includes.Entry` can resolve linked variant entries and show real names in the panel instead of bare IDs.

### Console warnings in `bun run dev`

Two warnings show up in the browser console whenever the panel is mounted in dev mode:

- `Lit is in dev mode. Not recommended for production!`
- `Element ctfl-opt-preview-audience-switch scheduled an update ... causing a new update to be scheduled.`

Both are internal to `@contentful/optimization-web-preview-panel`'s own Lit components, gated behind Lit's `DEV_MODE` flag — which resolves from the bundler's `development`/`default` package export condition, the same mechanism that gives React its dev-mode warnings. Confirmed absent from `bun run build` output (grepped the built chunks for both strings — no matches). Not actionable from this codebase; nothing to fix here.

### Hotkeys

Ported from the equivalent Ninetailed-era hotkeys in `colorful-demo-2.0` (`src/design-system/settings-menu/settings-menu.tsx`), same key combination and gating:

| Shortcut               | Action                                        |
| ---------------------- | --------------------------------------------- |
| `Cmd/Ctrl+Shift+Alt+P` | Toggle the preview panel's drawer open/closed |
| `Cmd/Ctrl+Shift+Alt+R` | Reset the visitor profile (identity + traits) |

`PreviewPanelHotkeys` (`components/optimization/preview-panel-hotkeys.tsx`) registers a single `keydown` listener on `window`, gated by `useIsP13nEnabled()`, mounted as a sibling of `<PreviewPanel>` inside `OptimizationProvider`. `event.code` (not `event.key`) is checked so the shortcut is tied to physical key position, not the active keyboard layout — same reasoning as the original.

- **Reset** calls `resetUser` from `useOptimizationActions()` — the SDK's own public, typed `sdk.reset()` binding. Equivalent to the old code's `ninetailed.reset()`.
- **Toggle** has no equivalent public API in the new SDK (unlike the old SDK's `window.ninetailed.plugins.preview.toggle()`, which the plugin itself attached to `window`). The only mechanism confirmed to actually toggle the drawer is clicking the panel's real toggle button, which lives in its own (open-mode) shadow DOM: `document.querySelector("ctfl-opt-preview-panel").shadowRoot.querySelector(".toggle-drawer").click()`. See the pitfall below for the dead end that preceded this.

## Content Model

Extending a content type for personalization is a CMS-side change — done via the Contentful Personalization app's "Personalizable content types" configuration in the Contentful UI, not a code change. It adds an `nt_experiences` reference field (pointing at `nt_experience` entries) to that content type. Until a content type is extended, `<OptimizedEntry>` always resolves to the baseline entry for it — the integration is fully live for analytics regardless, and a safe no-op for personalization until that field exists.

Currently extended in this space (per the generated types in `types/contentful/`):

| Content type   | Registered component config                      |
| -------------- | ------------------------------------------------ |
| `alert`        | `components/rendering/configs/alert.ts`          |
| `banner`       | `components/rendering/configs/banner.ts`         |
| `callToAction` | `components/rendering/configs/call-to-action.ts` |
| `collection`   | `components/rendering/configs/collection.ts`     |

`alert`, `callToAction`, and `collection` were already registered content types before personalization was added — no component code changed when they were extended, which is the point of routing everything through `ComponentResolver` (see [Adding New Personalizable Content](#adding-new-personalizable-content) below). Re-run `bun run generate:types` after extending additional content types in Contentful, so `nt_experiences` shows up on their generated skeleton types.

The `nt_experience`, `nt_audience`, and `nt_mergetag` content types themselves (installed by the Contentful Personalization app) are generated too — see `types/contentful/TypeNt_experience.ts`, `TypeNt_audience.ts`, `TypeNt_mergetag.ts`.

## Several Experiences on One Component

A component's `nt_experiences` is an ordered list, and the SDK renders the **first** experience in it that the visitor is selected into (`OptimizedEntryResolver.getOptimizationEntry` runs a `.find()` over the array). Array order is the priority: if a visitor matches two audiences, the one listed first wins. An experience with no `nt_audience` matches everyone (the preview panel shows it under an "All Visitors" group), so put it last unless it should override the rest. To change priority, reorder the list on the baseline entry and republish it.

## Creating Experiences With `/optimize-content`

The `/optimize-content` skill builds the audience, variant, experience and `nt_experiences` link for you (and audits or troubleshoots existing ones). It dry-runs the plan first, then creates and publishes on your approval, and `--rollback` restores the baseline's list. `find-baseline.ts <page-slug>` lists a page's components and the experiences already on each. See `.claude/skills/optimize-content/SKILL.md`.

## Adding New Personalizable Content

Because everything routes through `ComponentResolver`, there is no "Optimization" step in [Adding Components](../components/adding-components.md) — register your new content type there exactly as documented, and it gets analytics + personalization for free once rendered.

## A Tailwind Gotcha: Direct-Child vs Descendant Selectors

The SDK's `<OptimizedEntry>` wrapper renders with `style="display: contents"` — invisible for layout, but it still counts as a real DOM node for CSS selectors. If a container styles its image with Tailwind's `*:` (direct-child only) variant expecting `ComponentResolver`'s output to be the immediate child, that style now lands on the SDK's wrapper `<div>` instead of the actual image — which has no box to size, since `display: contents` generates none. The fix is Tailwind v4's `**:` (descendant, any depth) variant, which reaches through the wrapper regardless of how many components sit in between:

```tsx
// Breaks once personalization is enabled — OptimizedEntry's display:contents
// wrapper is now the direct child, not the image inside ComponentResolver
<div className="relative aspect-video overflow-hidden *:absolute *:inset-0 *:h-full">
  <ComponentResolver data={media} />
</div>

// Correct — reaches through any wrapper depth
<div className="relative aspect-video overflow-hidden **:absolute **:inset-0 **:h-full">
  <ComponentResolver data={media} />
</div>
```

If you write a new component that styles an image/media container this way, use `**:` from the start rather than `*:`.

## Common Pitfalls

### Reading `process.env` inside a client component

See ["Why props, not env reads"](#why-props-not-env-reads) above — this causes a hydration mismatch, not just a stale value. Always compute Optimization env vars in a Server Component and pass them down as props.

### Wrapping `ComponentResolver` output with `*:` (direct-child) Tailwind styling

See the [Tailwind gotcha](#a-tailwind-gotcha-direct-child-vs-descendant-selectors) above. Use `**:` for any container whose immediate child is (or wraps) `ComponentResolver`.

### Building a synthetic entry for `MergeTag`

`getMergeTagValue()` validates its argument against a schema requiring the real `nt_mergetag` entry shape (`sys.contentType.sys.id`, full `fields`). A hand-built `{ fields: { nt_mergetag_id, nt_fallback } }` object fails that validation silently and always falls through to the fallback value. `MergeTag`'s `entry` prop is typed as the SDK's own `MergeTagEntry`, and `rich-text.tsx` only reaches it after narrowing with `isMergeTagEntry` — so this mistake is caught at compile time rather than silently degrading at runtime.

### Importing `isMergeTagEntry` / `MergeTagEntry` from `/core-sdk`

This typechecks fine but crashes at runtime ("Export isMergeTagEntry doesn't exist in target module") — the SDK's type declarations bundle these under the main `@contentful/optimization-core` entry point, but the compiled `.mjs` doesn't actually export them there. Always import from `@contentful/optimization-react-web/api-schemas`.

### Passing a Contentful `EntryCollection` straight from a Server Component to a Client Component

Fails at runtime with "Only plain objects can be passed to Client Components from Server Components" — despite `EntryCollection`'s type declarations looking like a plain data shape. The `contentful` SDK's response objects have `sys` fields built with `Object.create(null)` (a `null` prototype), which passes every practical "is this just data" check except React's specific `Object.getPrototypeOf(obj) === Object.prototype` test. `getOptimizationPreviewEntries()` works around this by round-tripping each collection through `JSON.parse(JSON.stringify(...))` before returning it — safe here since Contentful field values are already JSON-serializable in this SDK version (dates are plain ISO strings, not `Date` objects). If you fetch more `EntryCollection`s to hand to a client component, apply the same round-trip.

### Rendering a component outside `<P13nEnabledContext.Provider>` in `OptimizationProvider`

`OptimizationProvider` renders `<OptimizationRoot>`, then `<NextAppAutoPageTracker />`, then (originally) `<PreviewPanel>`/`<PreviewPanelHotkeys>` as _siblings_ of `<P13nEnabledContext.Provider value={true}>{children}</...>` rather than inside it. Anything rendered outside that provider sees the context's default value (`false` from `createContext(false)`), not `true` — so `useIsP13nEnabled()` silently returns `false` inside it even though the SDK is genuinely mounted and active. This is easy to miss because it fails quietly: no error, no crash, the affected component's `useEffect` just returns early and does nothing. `PreviewPanel` never called `useIsP13nEnabled()` so this went unnoticed until `PreviewPanelHotkeys` did. Any new component added inside `OptimizationProvider` needs to render _inside_ the context provider, not alongside it.

### Assuming the preview panel's custom events are writable from outside

The panel dispatches `ctfl-opt-preview-panel-drawer-toggle` (and `-reset`) on itself when its own UI is used, and `attachOptimizationPreviewPanel`'s setup code listens for those same event names on the panel element — which looks like a symmetric, externally-triggerable API. It isn't: dispatching that event manually updates a separate SDK-level observable, not the panel's own `data-open` attribute/drawer state. Confirmed by testing both paths directly in a browser — only calling `.click()` on the real button (`panel.shadowRoot.querySelector(".toggle-drawer")`) actually toggles the drawer. See [Hotkeys](#hotkeys) above.

## Key Files Reference

| File                                                  | Purpose                                                                        |
| ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| `components/optimization/optimization-provider.tsx`   | `OptimizationProvider` + `useIsP13nEnabled()`; mounts `PreviewPanel`/hotkeys   |
| `components/optimization/optimized-entry-wrapper.tsx` | Wraps `ComponentResolver`'s output; no-ops when disabled                       |
| `components/optimization/merge-tag.tsx`               | `<MergeTag>` — resolves an `nt_mergetag` entry to visitor-specific text        |
| `components/optimization/preview-panel.tsx`           | `<PreviewPanel>` — attaches the SDK's editor/QA Web Component, draft-mode only |
| `components/optimization/preview-panel-hotkeys.tsx`   | Toggle/reset hotkeys for the preview panel — see [Hotkeys](#hotkeys)           |
| `lib/contentful/env.ts`                               | `isP13nEnabled()`, `getP13nClientId()`, `getP13nEnvironmentId()`               |
| `lib/contentful/queries.ts`                           | `getOptimizationPreviewEntries()` — fetches `nt_audience`/`nt_experience`      |
| `app/[locale]/layout.tsx`                             | Computes env + draft-mode state server-side, wires `OptimizationProvider`      |
| `components/rendering/component-resolver.tsx`         | Renders every entry through `OptimizedEntryWrapper`                            |
| `components/rich-text/rich-text.tsx`                  | `nt_mergetag` special case in `INLINES.EMBEDDED_ENTRY`                         |

## Next Steps

- [Component Overview](../components/overview.md) — `ComponentResolver` as a central integration point
- [Content Preview](../contentful/content-preview.md) — the parallel pattern for draft mode state in client components
- [Adding Components](../components/adding-components.md) — register a new content type (gets personalization for free)
