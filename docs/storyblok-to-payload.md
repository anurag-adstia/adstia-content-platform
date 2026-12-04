# Storyblok → Payload content model mapping

This is the reference for writing the content migration and for switching the frontend from Storyblok to Payload.

The Payload models were built from the live Storyblok content: all 112 stories, 10 content types and 59 nestable components. **Field names match Storyblok exactly**, typos and capital letters included (`accordian`, `comparsionItems`, `Title`, `ButtonText`). The sections below list every difference from Storyblok.

## Content types → collections and globals

| Storyblok content type | Stories | Payload | Notes |
| --- | --- | --- | --- |
| `insurancePage` | 87 | collection `insurance-pages` | |
| `carrierPage` | 11 | collection `carrier-pages` | Same fields as insurance pages, plus `widgetContent` |
| `legalPage` | 5 | collection `legal-pages` | |
| `author` | 3 | collection `authors` | |
| `homePage`, `aboutPage`, `knowledgePage`, `archivePage` | 1 each | collection `pages` | `pageType` = `home` / `about` / `blog` / `archive` picks which fields apply |
| `siteNavigation` (story `site-navigation`) | 1 | global `site-navigation` | |
| `site-schema` (story `site-schema`) | 1 | global `site-schema` | |
| assets | | collection `media` | `alt` is optional. `storyblokAssetId` keeps the original asset id |

All page collections and both globals have drafts enabled, which matches Storyblok's draft/published workflow. The public API only returns published documents. The frontend should use the Local API, passing `draft: true` for previews.

## Story-level fields

Storyblok keeps these outside `content`. In Payload they are normal fields on every page collection:

| Storyblok | Payload |
| --- | --- |
| `story.name` | `name` (used as the admin title, and as the fallback meta title). For authors, the content `name` field is used instead |
| `story.slug` | `slug` |
| `story.full_slug` | `fullSlug`: unique, with leading and trailing slashes stripped automatically. The homepage is `home`, and `car-insurance/` becomes `car-insurance` |
| `story.uuid` | `storyblokUuid`: read-only. Use it to resolve references and to make the migration re-runnable |
| `story.first_published_at` | `firstPublishedAt`: set automatically on first publish. The migration should copy the original value |
| `story.published_at` | `publishedAt`: set automatically on every publish |
| `story.tag_list` | `storyTags` (insurance and carrier pages). Used for `with_tag` listings, e.g. `reviews` |

## Blocks vs arrays vs groups

- **Blocks** (`blockType` = Storyblok component name) are used for components that appear in a slot that accepts several component types, or inside rich text. They are registered once in `config.blocks` (see `src/payload/blocks/`) and referenced by slug.
- **Arrays** are used for lists that only ever hold one component type, e.g. `faq.faqItem`, chart rows, `heroSection.heroHighlights`, breadcrumb items and nav links. Each array item holds the component's fields, without `component` or `_uid`.
- **Groups** are used for slots that always hold exactly one component: `heroSection`, `breadcrumbs`, carrier `widgetContent` (driverFeel), archive `tagArchive`, footer `mainFooter`.
- `zipcodeForm` (field `form`) is an array with at most one item.

| Storyblok component | Payload |
| --- | --- |
| `contentSectionWrapper` | `contentSections[]` array. Each item has `bgColor`, `padding` and a `contentSection` blocks field (`contentSection`, `carrierCardWrapper`, `sources`) |
| `pageSection` | block (insurance/carrier `pageSection` field, homepage `sections`) |
| `homeHeroSection` | block (homepage `sections`) |
| `heroSection` + `heroHighlight` | `heroSection` group with a `heroHighlights[]` array |
| `breadcrumbs` + `breadcrumb_item` | `breadcrumbs` group with an `items[]` array |
| `listItem` | arrays of `{ item }`: `tags`, `pros`, `cons`, `bestForTags`, `sameAsBlock` |
| `accordianItem`, `faqItem`, `tabsItem`, `illustratedCardItem`, `card`, `carouselItem`, `trustItems` | arrays inside their parent block |
| `chartBarRow`, `chartBarGroupedRow`, `chartChartRow` | `items[]` arrays inside the chart blocks |
| `tableColumn`, `tableRow` | `columns[]` and `rows[]` arrays inside `simpleTable` |
| `sectionsWrapper` + `sections` (aboutPage) | **renamed** `aboutSections[]`, each with a `sectionWrapper[]` array (`sections` is the homepage's blocks field in the same collection) |
| `listarticle` (knowledgePage) | `articleListing[]` array |
| `navItem`, `megaMenuItem`, `menuColumn`, `menuPromo`, `navLinkItem` | nested arrays in `site-navigation` (`mainMenu[].megaMenu[].Columns[].links[]`, `promo[]`) |
| `footerBlocks` | `mainFooter` group (`footerItemBlocks[]`, `footerLegalMenu[]`) |
| `contactPoint`, `personSchema` | `contactPointBlock[]` and `founderBlock[]` arrays in `site-schema` |
| `driverFeel` | `widgetContent` group on carrier pages |

All other components are blocks with the same name: `accordian`, `button`, `cardsWrapper`, `carrierCardWrapper`, `chartBarGrouped`, `chartBarHorizontal`, `chartCircle`, `comparisonCarrierCard`, `contentSection`, `ctaBox`, `DetailedCarrierCardItem`, `carrierCardSmall`, `faq`, `illustratedCard`, `insuranceCalculator`, `logoCarousel`, `mapCarrierCardItem`, `prosconsBlok`, `quickFacts`, `reviewsCarrierCardItem`, `shortCarrierCardItem`, `simpleTable`, `smallCarrierCardGrid`, `sources`, `tabs`.

## Rich text

Storyblok richtext has to be converted to Lexical JSON, including `blok` nodes, which become Lexical `block` nodes. Lexical can't handle rich-text blocks that contain themselves, so there are three editors:

| Editor | Where it's used | Blocks it allows |
| --- | --- | --- |
| full | top-level rich text: `contentSection.content`, `pageSection.paragraph`, `legal-pages.content`, `authors.expertise`, about `sectionWrapper[].paragraph` | leaf blocks + `accordian`, `cardsWrapper`, `tabs`, `nestedContentSection` |
| mid | `accordian.accordianItem[].answer` | leaf blocks + `nestedContentSection` |
| leaf | `nestedContentSection.content`, `cardsWrapper.cards[].paragraph`, `tabs.items[].content` | `button`, `carrierCardWrapper`, `chartBarGrouped`, `chartBarHorizontal`, `chartCircle`, `comparisonCarrierCard`, `ctaBox`, `faq`, `illustratedCard`, `insuranceCalculator`, `logoCarousel`, `prosconsBlok`, `quickFacts`, `reviewsCarrierCardItem`, `simpleTable` |

**A `contentSection` inside rich text becomes the `nestedContentSection` block.** It has the same fields as `contentSection`, but its content uses the leaf editor. This covers every nesting pattern in the current content; the deepest is `contentSection > accordian > contentSection > illustratedCard`.

Other rich-text fields (FAQ answers, descriptions, bios, footnotes and so on) use the plain editor. Links inside rich text can point to any page collection. Storyblok's text colour marks (`textStyle`) become the Lexical text style (`color: …;`), which the site renders as before; empty and `inherit` colours are dropped. Emoji nodes become their character. See design doc §8.

## Value conversions

| Storyblok value | Payload |
| --- | --- |
| multilink `{ linktype: "story", id }` | link group `{ type: "reference", reference: { relationTo, value } }`. Resolve `id` through `storyblokUuid` |
| multilink `{ linktype: "url", url }` | link group `{ type: "custom", url }` |
| multilink `anchor` / `target: "_blank"` | `anchor` / `newTab` |
| asset `{ id, filename, alt, title }` | upload to `media` (keep the id in `storyblokAssetId`) |
| multi-asset (`ctaBox.logos`, `insuranceCalculator.carrierLogos`) | `hasMany` upload |
| story references (UUIDs): `author`, `editor`, `reviewer`, `dataReviewer` | `hasMany` relationship to `authors` |
| `manualRelatedArticles` | `hasMany` relationship to `insurance-pages` / `carrier-pages` |
| `carrierReference` | `hasMany` relationship to `carrier-pages` |
| plugin `smart-carrier-select` `{ carrier, vertical }` (`carrier_config`, `carrierName`) | group `{ carrier, vertical }`. `carrier` stays the path string, e.g. `/car-insurance/companies/geico`, because it's the key into the carrier ratings database. It is not a relationship |
| plugin `carrier-comparison` `{ carriers[], vertical }` | group `comparsionItems { carriers (hasMany text), vertical }` |
| plugin `native-color-picker` `{ color }` | the hex string, stored in the same text field as color tokens (`primary_400`) |
| Storyblok table `{ thead[{value}], tbody[{body[{value}]}] }` (`simpleTable.table_data`) | `table_data { thead[{ value }], tbody[{ body[{ value }] }] }`, the same shape minus `_uid` and `component` |
| numeric strings: chart values, `tabs.defaultTab`, `tagArchive.limit` | numbers |
| `""` in selects and empty fields | omit, or use `null` |
| dates `"2025-12-25 00:00"` | ISO date strings |

## Fields left out

These are unused legacy fields that are empty in all current content:

- `legalPage`: `Seo`, `body`, `breadcrumbs`, `contentSections`
- `author`: `menuFooter`

## Database names

Postgres limits identifiers (table and enum names) to 63 characters, so long block tables and enums get shortened names. The `dbName` / `enumName` helpers are in `src/payload/blocks/dbName.ts`. This only affects table names in the database. Field names, the API and the generated types are unchanged.
