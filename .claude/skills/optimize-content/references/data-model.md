# Optimization data model (verified against space `zt19hs1ansqv`)

Source of truth for shapes: entries made by the Contentful Personalization App wizard. Don't invent fields. All values are keyed by the default locale (`en-US`) even though the fields are non-localized.

## Content types

| Type            | Fields                                                                                                                                                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nt_audience`   | `nt_name` (req), `nt_description`, `nt_rules` (req, Object), `nt_audience_id` (req, unique = own sys.id), `nt_metadata`                                                                                                                                       |
| `nt_experience` | `nt_name` (req, unique), `nt_description`, `nt_type` (`nt_personalization` \| `nt_experiment`), `nt_config` (req, Object), `nt_audience` (Link → nt_audience), `nt_variants` (Array of Link → Entry), `nt_experience_id` (unique = own sys.id), `nt_metadata` |
| `nt_mergetag`   | `nt_name`, `nt_fallback`, `nt_mergetag_id` — out of scope here                                                                                                                                                                                                |

`nt_experiences` (Array of Link → `nt_experience`) lives on the **baseline** component only, never on variants. In the reference space: `banner`, `callToAction`, `alert`, `collection`, `promotionalOffer`. The field in this project's space exists on `banner collection alert callToAction`.

## Never personalize a page

A page (any type with a `slug`: uniquePage, contentHub, blogPost, caseStudy, …) is a URL. Optimization swaps what a component renders _inside_ a page; swapping a whole page entry breaks routing, metadata, and URL building. Target the banner/CTA/collection placed on the page.

To add the field to a slug-less type that lacks it (confirm with the user first): `nt_experiences`, type Array, items Link → Entry with validation `linkContentType: ["nt_experience"]`, not required, not localized; then publish the content type.

## `nt_config` (single component, `EntryReplacement`)

Personalization (wizard draft, verified):

```json
{
  "distribution": [0, 1],
  "traffic": 1,
  "components": [
    {
      "type": "EntryReplacement",
      "baseline": { "id": "<baselineId>" },
      "variants": [{ "id": "<variantId>", "hidden": false }]
    }
  ]
}
```

A/B/C experiment (wizard-made, 2 variants, verified):

```json
{"distribution":[0.3333333333333333,0.3333333333333333,0.3333333333333333],"traffic":1,"components":[…same, variants:[{id,hidden:false},{id,hidden:false}]],"distributionType":"even-split"}
```

No `primaryMetric` key (goals are out of scope). An older published reference A/B had `traffic: 0` and `primaryMetric: ""`; ignore that, wizard-made ones use `traffic: 1`. Browser-verified: a 50/50 `nt_experiment` with `traffic: 1` and an All Visitors audience assigns visitors to a side and both sides can be toggled in the preview panel. An All Visitors audience changes nothing about the config shape.

`distribution` order is `[baseline, ...variants]` and sums to 1. `nt_config` variant IDs must equal the `nt_variants` links.

## Audiences

`nt_audience_id` = the audience's `sys.id`. Rule templates (copy verbatim, only change values):

- `rules-all-visitors.json` — any page view of any URL, or any track event. **Match audiences by these rules, never by name.**
- `rules-page-count.json` — N+ page views (`count` is a number here; All Visitors uses the string `"1"` — keep whatever the template has).
- `rules-page-url.json` — page URL **contains** a string (copied from a wizard-made "Visited BLog" audience). Change only the condition `value` (e.g. `case-studies`; no slashes needed). Use this for any path-based audience; `rules-page-count.json` can't match a path.
- `rules-location.json` — `key: "countryCode"`, `value: "US"`. Change only `value` (ISO country code). Region/city keys not captured.
- `rules-device.json` — condition value `"mobile"`. Change only the condition `value`. Other device values not captured.
- `rules-utm.json` — condition `context_campaign_name` equals `"email"`. Only the campaign-name parameter is captured; change `value`. Other UTM params (source, medium, …) are NOT captured: have the user build those in the wizard.
- `rules-trait.json` — type `identify`, `key: "loyalty_program"`, `value: "true"` (strings). Change `key` and `value`.

Structures differ per type (location/trait have empty `conditions`, device/UTM nest the match in `conditions`), so copy a template whole and edit only the values named above. Operators other than the ones in the templates (e.g. "not equal", "contains") are not captured.

## Priority when a baseline has several experiences

The SDK renders the **first** experience in the baseline's `nt_experiences` array that the visitor is selected into (`OptimizedEntryResolver.getOptimizationEntry` does `.find()` over the array). Array order is the priority order; audience type doesn't matter. A visitor matching two audiences gets the one listed first. An experience with no `nt_audience` matches everyone, so list it last unless it should beat the rest. Plans set this with `"priority": "first"` (default `"last"`, appended). Not browser-tested; verify with the preview panel.

## Publish order

audience → link entries → variants → experience → baseline. Contentful refuses to publish an entry that links to an unpublished entry. The baseline goes last because it now links the experience.

## Known follow-up (foundational code, not this skill)

`components/rendering/component-resolver.tsx` chooses the component from the baseline's content type and renders the resolved variant through it. Same-type variants are safe; verify different-type variants render before promising them.
