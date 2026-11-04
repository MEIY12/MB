# Modelling PIM-backed data (products)

For commerce demos. The seed model has no `product` type; this describes the pattern to use when a demo adds one (the hallmark.com run did), so every demo draws the same line.

## The rule

In most real setups a **PIM** (product information management system) owns product facts: name, price, colors, inventory, technical attributes, images. Contentful should **enhance** that record with editorial and merchandising content, not copy the PIM into the CMS. Store a **join key** (`sku`) on the Contentful entry; in production, code resolves the PIM values by that key and merges them in before rendering.

A demo often has no PIM, so the PIM-owned fields exist as **fallbacks**. Mark them so nobody maintains prices by hand in a real build.

## Field split

| Owner      | Fields                                                                                                          | How to mark                                                                             |
| ---------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Join key   | `sku` (required, unique), `slug` (required, unique, URL segment)                                                | Name the field "SKU (PIM key)"                                                          |
| PIM        | title, price, colors, inventory, images                                                                         | Field name ends "(PIM)"; help text starts "FROM THE PIM" and says it is a demo fallback |
| Contentful | brand (link to `organization`), description (rich text), features (editorial highlights), related products, SEO | Help text says "Contentful-owned"                                                       |

Set the help text on the editor interface (`update_editor_interface`, `controls[].settings.helpText`), not in the field definition. The type's description should state the rule in one sentence.

## Components

Components read `fields` only and never care where a value came from, so adding a PIM adapter later is a merge step in the data layer (resolve by `sku`, overwrite the `(PIM)` fields) with no component changes. Format money with `Intl.NumberFormat` in one helper. Treat `inventory === 0` as sold out and `undefined` as unknown. A cart button in a demo is visual only: say so.

## See also

- [Choosing a Content Type](../contentful/choosing-content-types.md)
- [Card Patterns](../components/card-patterns.md)
