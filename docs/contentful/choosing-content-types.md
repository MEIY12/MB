# Choosing a Content Type

Which content type should hold a piece of content, and what to do when the right one has fields the source doesn't show. Written for people and AI agents rebuilding a page (see the `xerox-page` skill) or adding sections to a demo.

The short version: **use the existing content type that models the thing, and fill what the source shows.** A `caseStudy` with only a title, slug and image is better than a `callToAction` pretending to be one, because the rest of the system (cards, routes, URLs, related content, SEO, collections) already knows what a `caseStudy` is.

> **Source of truth.** Every fact about the content model in this doc (fields, required flags, character caps, dropdown values) describes the **seed model** in [`setup/content-setup.json`](../../setup/content-setup.json). A space that has been used to build a demo may have been extended since. To see exactly how, run `bun run .claude/skills/xerox-page/model-snapshot.ts --diff` (live space vs seed), or `--live` / default (seed) for a compact field listing. If this doc and the seed disagree, the seed wins and this doc is wrong: fix the doc.

## Preference order

Stop at the first rung that works.

1. **Existing type, existing layout.** The type models the thing and one of its registered `layoutType`s looks right.
2. **Existing type, new or restyled layout.** Same type, but no registered layout looks like the source. Add a `layoutType` or restyle the component. Do not change the type.
3. **Existing type, new content field.** Only for a piece of _content_ the type can't hold (an eyebrow, a tab label). Never presentation (color, alignment, size). First check whether another type already has the field you want, and link to that type instead.
4. **`callToAction`.** Only when the thing really is a promo: a heading, some copy and a button that exists to send the visitor somewhere. See [When `callToAction` is right](#when-calltoaction-is-right).
5. **A new content type.** Always the user's decision.

Adding fields to `callToAction` so it can imitate another type (`logo`, `metrics`, `eyebrow` to fake a case study card) is a smell. That is rung 3 skipping rung 1.

## Source pattern → content type

| What you see on the source page                             | Use                                           | Layouts that fit                                               | Notes                                                                                                                                                                                                                                   |
| ----------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Customer story card: image, headline, "read more"           | `caseStudy`                                   | `card`, `generic`, `editorial`; `hero` for a featured one      | Its `metrics` field takes `factoid`s (the "25% / 7x" numbers). `customer` takes `organization`s                                                                                                                                         |
| Article, blog post, report, ebook, press item, "resource"   | `blogPost`                                    | `card`, `generic`, `editorial`; `hero` for a featured one      | Report / Ebook / Article is a label, not a type; the source category is not a field (see below)                                                                                                                                         |
| Customer or partner logo (wall, strip, card overlay)        | `organization`                                | `avatar`, `compact`, `generic`, `editorial`, `hero`            | `logo` is an **Asset** link; `import-assets` already creates the asset                                                                                                                                                                  |
| Testimonial / pull quote with a name                        | `quote` (+ `person`, `organization`)          | `hero`, `editorial`, `generic`                                 | `attribution` is optional and takes `person` and/or `organization`. `quote.quote` is capped at 200 characters, so a long testimonial needs the cap raised (see Field limits)                                                            |
| A person (speaker, author, exec)                            | `person`                                      | `card`, `avatar`, `compact`, `hero`, `page`, …                 | Only `internalName` and `slug` are required; `avatar` and `shortBio` are optional                                                                                                                                                       |
| Big number + label ("4.6B deliveries")                      | `factoid`                                     | `generic`                                                      | Only `unit` (max 5 characters) and `label`. A stat that sits under a customer logo needs a `logo` field added (rung 3), linking `organization`                                                                                          |
| FAQ / accordion row with a question and answer              | `faqItem`                                     | `accordion`                                                    | A generic expandable block with a heading and rich text is a `flexFragment` (`accordion`/`panel`)                                                                                                                                       |
| Tab with a heading, copy and a link                         | `flexFragment`                                | `panel` (and `accordion`)                                      | Its `heading` is the tab label. It has no media or icon field in the seed: add `media` (and `icon` for tab icons) as content fields (rung 3) for tabs that need a picture, don't switch to `callToAction`                               |
| Event, webinar                                              | `event`                                       | `card`, `generic`, `hero`, `editorial`, `page`, `accordion`, … | Only `slug` is required; `eventStart`, `media`, `teaser`, `virtualEvent` are optional                                                                                                                                                   |
| Office, store                                               | `location`                                    | `card`, `generic`, `hero`, `editorial`, `page`                 |                                                                                                                                                                                                                                         |
| Help / documentation article                                | `supportArticle`                              | `page`, `generic`, `accordion`, `panel`                        |                                                                                                                                                                                                                                         |
| Hero banner: eyebrow, heading, copy, buttons, art           | `banner` (in a page's `hero` field)           | `hero`                                                         | Fields: `theme`, `heading`, `body`, `media`, `link`, `contentPosition`, `mediaPosition`, `size`. There is **no `eyebrow` field** (the type's description mentions one); add it as a content field (rung 3) if the source has an eyebrow |
| Promo strip with one button                                 | `callToAction`                                | `hero`, `editorial`, `generic`, …                              | This is what CTA is for                                                                                                                                                                                                                 |
| Row or grid of the above                                    | `collection` (curated) or `dynamicCollection` | see [Layout System](../components/layouts.md)                  | `collection.layout` picks the arrangement and the item `layoutType`                                                                                                                                                                     |
| Plain image, logo with no company behind it, decorative art | `mediaWrapper`                                | `generic`                                                      | Use an `organization` instead if it is a company's logo                                                                                                                                                                                 |
| Nav items, footer columns, legal links                      | `navigationItem` / `link` on `globalSettings` | n/a                                                            | `navigationItem.children` is capped at **5** and `globalSettings.primaryNavigation` at **5**: a footer column with more links, or a 6-item nav bar, needs the cap raised (see Field limits)                                             |

When a source section blends two patterns (a testimonial that also has a company logo), model each part with its own type and link them (`quote` → `person` → `organization`) rather than flattening them into one entry.

## Required fields and stubs

**In the seed model almost nothing is required.** Only these fields are:

| Type             | Required               |
| ---------------- | ---------------------- |
| `caseStudy`      | `title`, `slug`        |
| `blogPost`       | `title`, `slug`        |
| `supportArticle` | `title`, `slug`        |
| `uniquePage`     | `title`, `slug`        |
| `contentHub`     | `title`, `slug`        |
| `location`       | `locationName`, `slug` |
| `person`         | `internalName`, `slug` |
| `event`          | `slug`                 |

Everything else (`organization.logo`, `caseStudy.customer`, `callToAction.media`, `blogPost.publishDate`, `person.avatar`, …) is optional. So rebuilding a card for the right type usually means filling the title and slug from the source and leaving the rest empty: that is **not** a stub, it is just a sparse entry.

An entry is a **stub** only when it contains a placeholder value that the source did not show (for example a required `slug` you had to derive, or a field a space has made required). Mark those so they can be found and completed later.

**How to stub**

- **Text you have:** copy the visible source text verbatim (card headline → `title`; card teaser → `teaser`).
- **Text you don't have, but a field requires:** a short neutral line that says so, e.g. `Stub: not captured from the source page.` Do not invent claims, quotes, dates or numbers.
- **Optional fields the source doesn't show:** leave them empty. Do not fill them with placeholders.
- **Required enums, dates, media (only if a space has made them required):** the first allowed option; the date of the run; the closest `mediaWrapper` you have.
- **`slug`:** the last path segment of the source URL the card links to (`/case-studies/ruggable/` → `ruggable`). Then `buildUrlFromEntry` produces the same path as the source, even though that page isn't built yet.
- **Mark it:** add the Contentful tag `xerox-stub` to every stub entry (create the tag once with `create_tag`), and suffix nothing else onto `internalName` beyond the usual `Xerox: <page> – <section>`.
- **Record it:** under a `## Stubs` heading in `.xerox/<host>/<slug>/decisions.md`, one line per entry: type, entry ID, which fields hold placeholders, and the route it links to (and whether that route renders yet).

**Incomplete destination pages are fine.** A `caseStudy` card links to `/case-studies/<slug>`, which 404s until someone fills in the story. That is expected: note it in the report and in `decisions.md`; do not build the destination page unless asked.

**Check the live model, not just this doc.** Run `bun run .claude/skills/xerox-page/model-snapshot.ts --diff` before you create the first entry of a type: it shows what the connected space has changed since seeding, so you stub what is actually required there.

## Field limits

Stub text and verbatim source copy both have to fit the field. These caps are from the seed model (`setup/content-setup.json`; each row was checked against it); the live space can differ (`model-snapshot.ts --diff`). A publish that breaks one returns a 422 naming the field. Every `Symbol` field also caps at 255 characters, so long copy belongs in a `Text` or RichText field.

| Type                | Field                                                                                             | Cap        |
| ------------------- | ------------------------------------------------------------------------------------------------- | ---------- |
| `uniquePage`        | `teaser`                                                                                          | 200        |
| `collection`        | `items`                                                                                           | 10 entries |
| `collection`        | `heading` / `introduction`                                                                        | 80 / 300   |
| `collection`        | `viewMoreLink`                                                                                    | 2          |
| `dynamicCollection` | `heading` / `introduction`                                                                        | 50 / 200   |
| `caseStudy`         | `customer` / `metrics` / `customerQuote`                                                          | 1 / 2 / 1  |
| `caseStudy`         | `challenge` / `outcome`                                                                           | 500 / 500  |
| `blogPost`          | `teaser`                                                                                          | 200        |
| `blogPost`          | `author` / `relatedContent`                                                                       | 3 / 3      |
| `quote`             | `quote`                                                                                           | 200        |
| `quote`             | `attribution`                                                                                     | 1 entry    |
| `person`            | `shortBio`                                                                                        | 500        |
| `factoid`           | `unit`                                                                                            | 5          |
| `callToAction`      | `body` / `link`                                                                                   | 500 / 2    |
| `banner`            | `body` / `link`                                                                                   | 500 / 2    |
| `alert`             | `message`                                                                                         | 300        |
| `flexFragment`      | `link`                                                                                            | 2          |
| `supportArticle`    | `teaser` / `frequentlyAskedQuestions`                                                             | 200 / 10   |
| `seo`               | `ogTitle` / `ogDescription`                                                                       | 90 / 200   |
| `mediaWrapper`      | `caption` / `altText`                                                                             | 50 / 150   |
| `navigationItem`    | `children` / `description`                                                                        | 5 / 200    |
| `globalSettings`    | `primaryNavigation`, `secondaryNavigation`, `footerNavigation`, `mobileNavigation`, `systemPages` | 5 each     |
| `globalSettings`    | `legalNavigation` / `announcement`                                                                | 9 / 2      |
| `microcopy`         | `value`                                                                                           | 800        |

**When the copy doesn't fit**, raise the cap on the existing type (`update_content_type` through the MCP, logged in `decisions.md`) rather than truncating the text or switching to a type with a roomier field. A limit is a validation, not part of what the type _is_. Stubs obey the caps too: keep placeholder text well under them.

## When a `collection` is right

A `collection` **groups several entries, or gives a set of entries a `heading` / `introduction`**. Both are real reasons. A one-item collection is rare and needs one of these:

- **Group:** two or more entries shown together (a card row, logo wall, carousel, tabs, accordion).
- **Heading or intro:** one or more entries that need a section title or intro paragraph above them, and no existing field on the entry itself holds it.

It is **not** right for a lone entry with nothing to add (put the entry straight into the page's `content`), or for a heading the entry already has (use the entry's own heading field). If you reach for a one-item collection to change how a single entry looks (a slim strip instead of `editorial`), add a layout variant to that entry's type instead (rung 2); don't wrap it.

## When `callToAction` is right

- A promo band or strip whose job is the button ("Take control of your AI visibility → Get started").
- A closing "talk to us" block, or cards that are purely "choose a path" links with no content type behind them.
- Items that really are generic promos in a hero field or collection.

It is **not** right for: a customer story, an article, a company logo, a testimonial, a statistic, a person, an FAQ row. Those have their own types.

## Worked example: contentful.com home

How the 19 sections of the first xerox run map, and what should have been used. (The first run built most of these as `callToAction`; this is the target mapping.)

| Section                                   | Built as (first run)                       | Should be                                                                                                                                 |
| ----------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Hero                                      | `banner`                                   | `banner` ✓                                                                                                                                |
| Four proof points with logos              | `factoid` with a `logo`                    | `factoid` (+ a `logo` field added to it, rung 3) + `organization` for the logos (not stubs: name and logo are optional)                   |
| Palmata strip                             | `callToAction`                             | `callToAction` ✓ (a promo)                                                                                                                |
| Featured case study (logo, 2 stats)       | `callToAction` + new `metrics`, `logo`     | `caseStudy` (`hero`) with `customer`, `metrics` (`factoid`s)                                                                              |
| Three case study cards                    | `callToAction` (`card`)                    | `caseStudy` (`card`) in a `collection`                                                                                                    |
| Icon columns, stat strip                  | `callToAction`, `factoid`                  | Judgment call for the columns: `flexFragment` + a `media` field, or `callToAction` (it has `media`); log which. `factoid` ✓ for stats     |
| Testimonials                              | `callToAction` with quote text in `body`   | `quote` + `person` + `organization`                                                                                                       |
| Accordion                                 | `faqItem` ✓                                | `faqItem` ✓                                                                                                                               |
| Platform tabs                             | `callToAction` with `eyebrow` as tab label | `flexFragment` (`panel`): `heading` = tab label, the panel's own heading as the first line of `body`, `media` field added for the picture |
| Ecosystem strip                           | `callToAction`                             | `callToAction` ✓                                                                                                                          |
| Persona tabs, services                    | `callToAction`                             | `flexFragment` (same note as platform tabs)                                                                                               |
| Resources (Report / Article / Ebook)      | `callToAction` with `eyebrow`              | `blogPost` (only title and slug are required), with the category recorded in `decisions.md` (or as a Contentful tag)                      |
| Logo wall                                 | `mediaWrapper`s                            | `organization`s (name + logo; 11 logos exceed `collection.items` max 10, raise the cap)                                                   |
| Closing "chat with sales / partner" cards | `callToAction`                             | `callToAction` ✓                                                                                                                          |

## Type reference

Required fields below are from the seed model (`setup/content-setup.json`); the generated types in `types/contentful/` agree. A space may have changed them: `model-snapshot.ts --diff`.

| Type             | Use for                                | Required fields                                                          | Registered `layoutType`s                                                |
| ---------------- | -------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `caseStudy`      | A customer success story               | `title`, `slug`                                                          | generic, card, page, hero, editorial                                    |
| `blogPost`       | Articles, posts, reports, ebooks       | `title`, `slug`                                                          | generic, card, page, hero, editorial                                    |
| `organization`   | A company: customer, partner, employer | none (`logo` is an Asset link)                                           | generic, compact, hero, editorial, avatar                               |
| `quote`          | A quotation with optional attribution  | none                                                                     | generic, hero, editorial                                                |
| `person`         | A named individual                     | `internalName`, `slug`                                                   | generic, card, compact, hero, editorial, page, avatar                   |
| `factoid`        | A statistic with a label               | none (`unit` is capped at 5 characters)                                  | generic                                                                 |
| `faqItem`        | A question and answer                  | none                                                                     | generic, accordion                                                      |
| `flexFragment`   | A heading + rich text block            | none                                                                     | generic, accordion, panel                                               |
| `callToAction`   | A promo with a button                  | none                                                                     | generic, card, hero, editorial, embedded-block (+ any added for a demo) |
| `banner`         | Hero banner                            | none (`theme`, `contentPosition`, `mediaPosition`, `size` have defaults) | generic (used by a page's `hero` field)                                 |
| `event`          | An event                               | `slug`                                                                   | generic, card, page, hero, editorial, accordion, panel                  |
| `location`       | A place                                | `locationName`, `slug`                                                   | generic, card, page, hero, editorial                                    |
| `supportArticle` | Help content                           | `title`, `slug`                                                          | generic, page, accordion, panel                                         |
| `uniquePage`     | A one-off page                         | `title`, `slug`                                                          | generic, page                                                           |
| `collection`     | Curated group of the above             | none (`theme` and `layout` have defaults)                                | generic (arrangement via `layout`)                                      |
| `mediaWrapper`   | An image with focal point, alt, accent | none                                                                     | generic                                                                 |

The registry in `components/rendering/configs/` is the source of truth for layouts; `docs/components/card-patterns.md` shows what each rung of the card ladder looks like.

## If the right type has no layout that looks right

Add a `layoutType` to that type (rung 2): a new component file and one line in its config. See [Adding Components](../components/adding-components.md) and [Card Patterns](../components/card-patterns.md). The type and its entries stay the same, so the content keeps working with every other part of the system.

## Keeping this doc honest

Model facts here come from the seed (`setup/content-setup.json`), never from a particular demo space. When a build adds fields, raises caps or adds dropdown values, those are **demo additions**: `model-snapshot.ts --diff` lists them. They belong in the demo's `decisions.md`, not in this doc. Improving this doc with general lessons (a better type mapping, a new layout pattern, a gotcha) is welcome, but only as an optional last step after the person who asked for the build has confirmed the result looks right (see step 9 of the `xerox-page` skill). `setup/content-setup.json` itself is only ever changed by the maintainer, through a migration (see [contributing upstream](../contributing-upstream.md)).

## Next Steps

- [Content Types and TypeScript](./content-types.md): how the generated types work
- [Card Patterns](../components/card-patterns.md): what `generic` / `card` / `hero` / `editorial` look like
- [Layout System](../components/layouts.md): how collections choose item layouts
