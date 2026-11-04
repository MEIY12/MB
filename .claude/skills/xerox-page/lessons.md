# Xerox lessons

Read this when a step in `SKILL.md` misbehaves or before a long run. Each entry is a **trigger → symptom → fix**. Numbers are examples of scale, not targets; measure the page in front of you. Add new lessons in the same shape and leave out where they came from.

## Process

- **Look before you plan.** Run `compare-page` once after the theme step (the local route can be empty; you only need `compare/1440/source.png`), then `strips.ts` to cut the source into ~1,500px bands and view them with Read. Planning from extracted text alone finds the real layouts late and changes the model in several rounds.
- **One model round per type.** `update_content_type` re-sends and echoes the whole type each call. Collect every field, layout value and limit change for a type from the plan and send them together. Get the JSON from `model-snapshot.ts --json <type>`, not a full `get_content_type`.
- **Run a caps pass during planning.** Compare every source string with the live field caps (`model-snapshot.ts --live`): headings, quotes, teasers, `seo.ogDescription`, `person.shortBio` (use `bio` rich text for longer). Also check whether the page has two different texts for one thing (hero deck vs card teaser, meta description vs deck) before settling on field names. Missed caps cost one extra model round each.
- **Script the entries** (step 6d). Format with `bunx prettier --write` _before_ scripted find-and-replace edits; prettier rewraps strings and breaks the match.
- **Rebuilds dominate wall-clock** (about a minute each). Batch fixes per rebuild; content-only changes need `serve.sh --no-build` or nothing. `next dev` is fine to eyeball a style tweak, never for numbers.
- **Fan out only after the pattern is proven.** Once one section is verified end to end, sections are independent. Each on its own component file and data block, shared-file edits kept small.
- **Try spacing values with `tweak.ts` before editing code.** `--variant 'gap-5=:root{--page-gap:5rem}'` for three or four values prints the page-height delta for each with no rebuild; pick the one nearest zero, write it once, rebuild once (one run took the delta from -512px to -32px).
- **Don't tune a global token by feel.** Changing `--page-gap` four times chasing the whole-page % wasted rounds: that % mostly measures cumulative offset. Set the token once from the measured gaps in the plan, then judge by `compare-sections` Δh.
- **Clean up temp scripts** (`_probe.ts`, `_ys.ts`) in the `.xerox` folder before finishing.
- **macOS shell:** BSD `sed -i` needs `-i ''` (prefer the Edit tool or a Python replace with an `assert`); `strips.ts` takes negative offsets as `--local-offset -700` or `--local-offset=-700`; a `&&` chain keeps going into later `;` commands, so don't append log lines after a fragile command.
- **Scaffold before you fan out, and write a `brief.md`.** Register the new type, layoutTypes and placeholder components yourself, and put the shared rules (what each agent may edit, the look tokens, how to verify) in one `brief.md` that every prompt points to. Agents finished in about 5 minutes with no file conflicts; the only gap was a model need none of them could change.
- **Run entry scripts from the repo root** (`bun run .xerox/<host>/<slug>/NN-x.ts`): `.env` isn't found from the xerox folder. Scripts import the helpers with `../../../.claude/skills/xerox-page/lib/cma`.

## Measuring

- **Heading anchors, not the whole-page %.** `anchors.ts` prints the y of every heading on source and local, the drift and the step each section added. Fix the biggest step first. It scrolls to the very bottom before measuring because lazy images change the source height by hundreds of pixels between loads; use the same baseline for everything, at 1440 and 390.
- **Pixel % is mostly drift, not fonts, once the font is exact.** What remains is text blocks sitting 10-50px off (every line then counts as wrong), photo crops and overlays, and art that differs on mobile. Use the % as a trend line. Don't build tooling to score photo areas separately; the strips show crop and position faster.
- **Spot tools can mislead.** If `compare-sections.ts` disagrees with a side-by-side strip (a large height gap the strips don't show), trust the strips and `anchors.ts`.
- **Sticky sidebars and reveal-on-scroll break two tools.** `anchors.ts` also matches the sidebar's copies of headings; full-page screenshots blank headings that fade in on scroll (source and local alike), so the first strip looks empty. Use `heading-diff.ts` (main-only headings, per-section step, page height) and check the top with a viewport screenshot.
- **Widths at two viewports before polishing.** Compare `x`/`width` of container edges, hero columns and card columns at 1440 **and** 1867+. Equal there means structurally right; later mismatches are detail.
- **`compare-sections.ts` crashes at `--viewport=390`** ("Image sizes do not match" in pixelmatch). Judge mobile by the page % and `strips.ts --side --viewport 390`.

## Spacing and layout

- **Probe before tuning a spacing token.** `app/globals.css` has `section { my-24 }` (96px top and bottom) and flex gaps don't collapse margins, so a section inside `.stack` gets `--page-gap` + 192px. Check the computed margins of a section's ancestors (a 10-line probe) before touching `--page-gap`.
- **Every new `<section>` needs `my-0`**, including sections written inside a page component, or the global margin stacks between bands. Spend spacing explicitly.
- **Make `--page-gap` responsive from the start** (a large desktop value, roughly half on phones) and check 390 with `anchors.ts --viewport 390`.
- **Cards inside a custom grid:** `CardLink` carries a `.container` class that adds inline padding, so a hand-made grid looks inset. Add `[&_.container]:px-0` to the grid.
- **Collection items sit in `display: contents` wrappers**, so CSS like `:first-child` on a grid must target the wrapper's child too (`[&>:first-child>*]`). The same goes for sizing: `[&>*]:w-40` hits the wrapper and does nothing, use `[&>*>*]:w-40` (a logo row rendered one full-width logo per line until this was fixed).
- **Rows that scroll sideways on the source stack on yours.** Tile, logo and icon rows usually become one horizontal strip on phones. Add `max-md:flex max-md:flex-nowrap max-md:overflow-x-auto` to the layout and `max-md:[&>*>*]:shrink-0` plus a fixed item width; leaving them as grids added thousands of pixels to the 390 height. Promo ribbons that rotate on mobile: show the first only.
- **Mobile (390) checklist:** logo walls wrap to two rows (`flex-nowrap overflow-hidden` below `md`); fixed image heights (`h-[400px]`) become an aspect ratio below `md`; buttons go full width; media order (text first); 2-column grids collapse to 1; section padding scales down. Sources often swap in a different mobile hero image you can't match from desktop captures.

## Capturing assets

- **Hide cookie/consent banners and the sticky header before element or clip screenshots** (art, video posters, logos): add a style tag hiding `[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i]`. Open every saved raster before uploading.
- **Video posters: screenshot once, right after load.** A full-page capture can catch a player in a transient state (a splash the live page doesn't show). Capture the container right after load, open it, move on; don't hunt for frames or install ffmpeg.
- **Logo marquees repeat images** and the same logo can appear in several colour variants. Match each file to a company by the name next to it or the alt text, never DOM order.
- **Re-capturing an image needs a new key AND new alt text:** `localImage` skips re-upload for an existing key, and mediaWrapper `internalName` must be unique.

## Content model

- **Stand-alone sections are not collections.** A statement band is a `flexFragment` (heading + body); a video section is the `video` entry with its own title/description; a diagram with heading and copy and no button is a gap to ask about. Before proposing a new type, ask whether an existing type with a new layout covers it. A gap is for a thing with its own content.
- **A strip above the hero doesn't fit the `hero` field.** `uniquePage` renders only `hero[0]`, full-bleed, before `content`, so shortcut pills or a ribbon that sits above the hero have nowhere to go. Options, depending on what the site needs: (a) if it is a site-wide message, use `globalSettings.announcement` (raise the cap if needed); (b) allow `banner` in `uniquePage.content` and render banners full-bleed, then put the strip and the hero in `content` in source order (what the hallmark.com run did; it also allows a banner mid-page); (c) add a field for the slot above the hero, named for the relationship rather than the position. Not a rule: pick by whether the strip is site-wide or per page, and don't add a field until a page needs it.
- **Check which rich-text nodes a field allows** when the source has a list. `callToAction.body` allowed links only, so bullet lists failed to publish until `unordered-list` and `list-item` were added (same round as the other changes to that type).
- **Check where each entry will live** before the first model round: compare planned child types against the parent field's allowed link types (`model-snapshot.ts --type <parent> --live`), including `uniquePage.content`. A type that isn't allowed there costs an extra round on the busiest type.
- **Field names to remember:** `link` has `label` and `urlTarget` (not `url`); `globalSettings` has no description field (use a microcopy entry); `organization.logo` is an Asset link (`localImage` returns the mediaWrapper id; the asset id is `xh-asset-<key>`).
- **`apply-theme` can pick a radius from pill buttons.** A 35px button radius became `--radius: 2.188rem`, which rounds every card. After applying, set `--radius` to the card radius and make the button pill-shaped in `button.tsx`.
- **Check displayed dates against the source.** Date-only Contentful values (`2026-05-31`) render a day early for viewers west of UTC unless formatted in UTC (`formatPublishDate` does).
- **Agents' file ownership:** the edits that cross it are usually small but avoidable. Settle theme-level concerns before fan-out (a surface that spans two collections, carousel card width, how a `callToAction` with media registers), because agents can report them but not edit shared files.
- **Subagent mistakes seen more than once:** hooks called after an early `return` (`react-hooks/rules-of-hooks`), logo crops matched to the wrong person, doubled quote marks, text colour lost on dark surfaces (rich-text styles override inherited colours, so set it on the paragraphs), copy truncated with "…" to fit a cap.

## Extractor coverage

The raster and interactive extraction (Lottie/canvas screenshots, click-through of tabs and accordions, panel images, surfaces) have only been exercised on a few marketing sites. On a new site, check `rasters/`, `interactive[]` (including `panelImages`) and `sections[].surfaces` in `extract.json` before relying on them, and note any miss in `decisions.md` so the extractor can be improved. If sections look wrong (a layout shell as the only section, or dozens of fragments), re-run with `--root "<selector>"`. The default root can latch onto a ribbon or banner carousel (a page with five tiny sections was really a 5,800px page), so check the section list first. Text for tab panels that are not showing is often missing from `sections[].text` (only the visible tab's products appeared); read the hidden panels with a one-off Playwright pass over the tab containers instead of guessing. Still not captured: avatars/icons inside tab triggers, icon-only link hrefs (social icons), hover/mega-menu content.
