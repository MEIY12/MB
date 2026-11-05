# Brief template (copy to `.xerox/<host>/<slug>/brief.md`, fill the `<…>` parts, then point every agent prompt at it)

Goal: recreate `<source url>` at `http://localhost:3000/<locale>/<path>` (production server already running on :3000; the lead rebuilds and compares). Source may be a saved copy: `.xerox/<host>/<slug>/source.html`.
Read first: `AGENTS.md`, `plan.md`, `decisions.md`, `extract.json` (per-section `rect`, `surfaces`, `links`, `hiddenText`), the image sheet (the NUMBER on a tile is what `x.mwAt(n)` takes), a worked example script from this folder, and the source bands `compare/1440/strips/*.png`.
Measure the source, don't eyeball: `bun run .claude/skills/compare-page/inspect-source.ts "<text in the section>" --src <source url or file://…>`.

## Rules (all agents)

- **Content:** types per `plan.md`. Copy text verbatim from `extract.json`. Never invent claims. If a field cap is exceeded, REPORT it; never truncate.
- **Report gaps, never work around them.** If a variation has no field, layout or component to carry it, write the exact need in your report. Do NOT: use an unrelated field as a layout switch (e.g. `theme` choosing image side), add global or `:has()`-keyed stylesheets to restyle a section from inside a card, or reuse a field for a different meaning (e.g. a tab label as an eyebrow). The lead decides whether it becomes a layout variant, a new content field or a model change.
- **Evidence before "not in the source".** Before you write "not captured", "not available" or "guess" about any asset, label or link, grep `source.html` (or the live DOM) for its visible text, alt text or class and put the grep result in your report. Common hiding places: open shadow roots (`<template shadowrootmode>`), inline `data:` SVGs, CSS backgrounds, hidden panels.
- **Never substitute for an asset that exists in the source** (a drawn logo, a stock icon, a lookalike photo). If you cannot find it after grepping, report it to the lead. Screenshotting the rendered output of something that cannot be recreated (Lottie, canvas, WebGL art) is fine and is what the extractor's `rasters/` step does.
- **Scripts:** idempotent, in the run folder, your prefix (`<NN>-`), deterministic ids with your id prefix, `internalName` = plain descriptor (no tool or page prefix, unique per type). Import helpers from `.claude/skills/xerox-page/lib/cma`. RUN them. Publish everything.
- **Never edit** the page's `content` / `hero` (the lead's `99-assemble.ts` owns order). Report top-level entry ids in page order.
- **Components:** follow `AGENTS.md` (props pattern, `usePreviewProps` tags with the `REMOVE WHEN SOURCE MAPS RETURN` comment, `Link` from `@/components/ui/link`, `cn()`, tokens from `app/globals.css`, barrel imports). Keep JSDoc headers.
- **Text colour:** on dark or tinted surfaces set the colour on the rich-text paragraphs (`[&_p]:text-white`); rich-text styles override inherited colours.
- **Autoplay:** any carousel or ticker you build must not start its timer when `usePrefersReducedMotion()` (`lib/use-reduced-motion.ts`) is true. The compare tools emulate it, so captures stay on the first slide.
- **Absolutely positioned media:** `CardThumbnail` makes every descendant `absolute`, so give the thumbnail its own size (aspect-ratio and width); `h-auto` or `items-center` collapses it to 0px and the image silently disappears.
- **Shared surface:** consecutive sections that sit on one gradient or tint are rendered by the page component inside ONE wrapper (the sections go transparent, including their `Emphasized` background and padding). Don't paint a per-section copy of it. `<who owns it>` implements the wrapper; everyone else renders transparent with the right text colour.
- **Ownership:** only edit the files your prompt lists. Shared files (`collection.tsx`, `layout-registry.ts`, `layouts/index.ts`, `configs/index.ts`, `content-type-ids.ts`, `globals.css`, `ui/*`, `section-theme.ts`) are the lead's: report the exact change instead.
- **Checks:** keep every file compiling at each save. Use `bunx tsc --noEmit -p .`, `bunx eslint <files>`, `bunx prettier --write <files>`. NEVER run `serve.sh`, `next build/dev`, `compare-page.ts`, git, or the MCP model tools; never change the content model.
- **Read-only render checks** are allowed against :3000 (data changes show at once, component changes only after the lead rebuilds): `check.ts <source> <path> --out <run>/compare --no-cache --viewports 1440`.
- Items inside collections sit in a `display: contents` wrapper: target `[&>:first-child>*]`-style selectors accordingly. Open every image you reference.

## Lead checklist (not for agents)

- Before launching: settle the shared surface owner, register new types/configs/layout scaffolds, list each agent's owned files in its prompt.
- **After the first two agents report, rebuild once and open one strip of each** before the rest land. Agents cannot see renders: clean `tsc`/`eslint` says nothing about an invisible image or dark-on-dark text. Feed shared fixes (container width, grid gap, section headers) back before assembling.
- Review every report for workarounds (the rule above) and for stubs; log them in `decisions.md`.
- Deliberate height deltas (a dropped runway, a removed widget) go in `decisions.md` as `deliberate-delta[@1440]: -964 <reason>` so `check.ts` reports the unexplained gap.

## Report (< 250 words)

Entry ids in page order, files changed, shared-file needs (exact change), model needs (field / cap / allowed type), stubs (tag `xerox-stub`), guesses, approximations.
