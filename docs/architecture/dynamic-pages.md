# Dynamic pages: section blocks and page types as data

Approved 2026-12-09. Replaces the fixed page templates with data, so a new kind of page needs no code, migration or deploy.

## 1. Problem

Page types are a fixed list in code: `PAGE_TEMPLATES` in `collections/Pages.ts` (home, about, blog, archive, insurance, carrier, legal). About 25 files depend on it:

- **CMS fields:** about 25 fields shown only for some types (`contentSections`, `aboutSections`, legal title and dates, `articleListing`, `tagArchive`, the carrier widget...).
- **Website:** a `switch` on `doc.template` picks one of six template components (`components/templates/index.tsx`). Behaviour also depends on type names: `template === 'carrier'` sets the block context and the schema.org type.
- **Studio and AI:** `SINGLE_PAGE_TEMPLATES`, `AI_PAGE_TEMPLATES`, the Content filters.

## 2. Model

- **A page** has shared fields (URL, SEO, authors, dates, settings) and `body`: a list of section blocks. Type-specific fields go away.
- **Section blocks** are today's template parts, as reusable blocks (§3). They sit in `body` next to the content blocks (Page Section, Tabs, FAQ...), with Layout & style (studio-admin.md §25–27).
- **Page types are data:** a `pageTypes` collection, per site:
  - name and icon;
  - a starter page (studio-admin.md §17);
  - the section blocks it allows;
  - default settings.

  Only super-admins create page types. "New page", the Content filters and AI generation read from it. Home is the page at `/`, not a type.

- **Behaviour comes from settings and blocks, not type names:**
  - each block contributes its own structured data (Article body → Article, FAQ → FAQPage, Legal text → WebPage);
  - the block context (the page's state, "carrier page") is a page setting;
  - the page wrapper (element, class, schema.org type) is a page setting.
- **Carrier data** (`widgetContent`) is not a section of the page. Carrier cards on other pages read it. It stays page data, shown for pages whose type has carrier data (Phase 4).

## 3. Section blocks

| Block (slug)                       | Fields                                                                                                         | Replaces                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Hero (`hero`)                      | the hero group's fields                                                                                        | `heroSection`                                                   |
| Article body (`articleBody`)       | content groups (background, padding, blocks); related articles (mode, layout, picks); show bylines in the body | `contentSections`, related settings, `showLastUpdatedBelowHero` |
| Article hub (`articleHub`)         | article lists (title, tag, layout)                                                                             | blog `articleListing`                                           |
| Article archive (`articleArchive`) | articles per page; only pages of one type                                                                      | archive template                                                |
| Legal text (`legalText`)           | title, subtitle, effective date, last updated, text                                                            | legal fields                                                    |
| Column section (`columnSection`)   | type, layout, background, sections                                                                             | one `aboutSections` group                                       |

Home `sections` and article "Intro sections" are plain blocks in `body`.

**One code path per part.** The old templates and the section blocks render the same part components:

- `HeroPart`, `ArticleGroups`, `HubBody`, `ArchiveBody`, `LegalText`, `ColumnSection`.

Moving a page to `body` (Phase 3) therefore leaves its HTML unchanged. The parity crawler compares each page's normalized `<main>` HTML (design.md §11), so that is the bar.

**Built in Phase 1 (proven equal by `test/unit/rendering/pageLayoutBlocks.test.tsx`).**

- About and legal pages built from blocks give exactly the template's HTML.
- The Article body, hub and archive blocks render exactly the template's part.
- One open point for Phase 2–3: the hero's wrapper differs by template.
  - The Hero block renders `<header class="heroSection">`, as about and archive pages do.
  - Articles wrap the hero in `<header><section class="heroSection" data-section="heroSection">`; the hub has no wrapper.
  - The generic page settles this, as a page setting or a reviewed parity difference.

**Page data in blocks.** Section blocks read the page through `context.page`:

- the document (authors, dates, breadcrumbs, product type);
- the request's `?tag=` and `?page=`.

Only top-level blocks get it; `nestedContext` drops it.

**Data and performance.**

- Blocks that need data are async server components using the cached fetchers (`getArticleSummaries`, `getListingSources`, React `cache`). Sibling server components render concurrently and the fetchers dedupe, so a page with several such blocks fetches each source once, in parallel. No extra loader layer is needed.
- Client code stays in `lazy.tsx`.
- The query cost of `body` was measured in Phase 3 (§6).

**Structure.** Each block has:

- a CMS definition (`blocks/`, field sets shared with the page in `fields/`);
- a renderer in the typed registry, which fails the type check when one is missing;
- its parts in `components/`.

## 4. Phases

Each phase is its own branch, and the site looks the same after each.

1. **Section blocks** (this branch):
   - extract the shared field sets, with no database change;
   - add the six blocks, not yet used by any field, so no tables are created;
   - split the templates into part components and give each block a renderer built from the same parts;
   - tests: each block renders the same markup as its template part.
2. **Generic page:**
   - add `body` and the page settings (wrapper, block context, schema);
   - a page with a `body` renders through the generic path, the others through their old template.
3. **Move the content:** a script converts the pages to `body`. The parity crawler must show no differences, or only reviewed wrapper differences (§6).
4. **Page types as data** (§7):
   - 4a: add the `page-types` collection and the page's `pageType`; code reads types, not template names; `template` stays, kept in step;
   - 4b: remove the template list, the type-specific fields and the old templates. This drops columns, so ask before running it on a shared database.
5. **AI:** generate any page type from its starter page and allowed blocks.

## 5. Phase 2: the generic page (built 2026-12-09)

- **`body`** ("Page sections", top of the Content tab) holds the page layout blocks and the homepage's sections (`PAGE_BODY_BLOCK_SLUGS`).
  - A page with sections is rendered by `PageBody` (`components/templates/PageBody.tsx`), whatever its template.
  - Pages without sections keep their template.
- **Settings** ("Layout & SEO (advanced)" in the editor's Config tab, shown once the body has sections):
  - **Page style** (`pageStyle`): the wrapper. It sets the element, the class (`.legalPage` carries styles; the others are markers) and how the Hero block is wrapped, each as its old template rendered it.
  - **Schema type** (`schemaType`): the wrapper's microdata type. *Retired 2026-12-21 (feature/page-schema-and-code):* hidden, and the site renders no microdata; the page's JSON-LD describes it instead (two descriptions of one page disagreed).
  - **Blocks get** (`blockContext`): nothing, product and state, or product as a carrier page.
  - Empty settings follow the page's template (`bodySettings`). This is transitional: page types bring defaults in Phase 4.
- **Proven equal:** for every page style, a page built from its body gives exactly its template's HTML (`test/unit/rendering/pageBody.test.tsx`), the hero wrappers included.
- **Other readers:** the fallback meta description and the legal page's JSON-LD read the body's Hero and Legal text blocks (`lib/content/pageParts.ts`). The rest of the JSON-LD still follows the template until Phase 4.
- **`showWhen` truthy:** an empty list counts as empty.
- **Migration** `20261209_174215_page_body`: adds the section blocks' tables (pages and versions) and the three setting columns. It drops and changes nothing.

## 6. Phase 3: moving the pages (built 2026-12-09)

- **Script:** `pnpm --filter @adstia/cms pages:to-body` (`backend/cms/src/pageBody/`).
  - With no word it reports what would move. `write` moves the pages. `undo write` empties the bodies again, so the template pages come back.
  - `only=<page id>` limits it to one page. A database not on this machine needs `allow-remote-database`.
  - The options are plain words because `payload run` drops arguments starting with `--`.
  - Pages that already have a body are skipped, so it can run again.
- **What each template becomes** (`toBody`, pure, with tests):

  | Template           | Sections                                                                                  |
  | ------------------ | ----------------------------------------------------------------------------------------- |
  | home               | its sections, as they are                                                                 |
  | about              | Hero, then a Column section per section group                                             |
  | blog               | Hero, Article hub (its article lists)                                                     |
  | archive            | Hero, Article archive (insurance guides, 10 a page)                                       |
  | insurance, carrier | Hero, its intro sections, Article body (groups, "dates below the hero", related articles) |
  | legal              | Legal text (subtitle, dates, text)                                                        |

  The settings are set from `TEMPLATE_BODY_SETTINGS` (`@adstia/blocks`). The website uses the same table for empty settings.

- **The old fields keep a copy**, so emptying the body brings the old page back. Block tables are shared by every place a block is used, so a row can't be in both with one id:
  - The body keeps the rows' ids, because anchors such as `#reviews-<id>` are made from them.
  - The old fields' copies get new ids.
- **Dates don't change.** The script writes through the database adapter, not Payload's update. An update would do three things this must not:
  - stamp every page as saved now (legal pages and articles show that date);
  - run the publish hooks;
  - publish an unpublished draft (it starts from the latest version).

  Three rows of each page get a body, each from its own content: the main document, the latest version and the latest published version. Older versions keep none, so restoring one brings back the template page.

- **The studio** hides a template's own content fields once the page has sections (`isOldPart` in `Pages.ts`): the hero, the section lists, the hub lists, the intro and content sections, the related articles settings and "dates below the hero", and the legal text.
  - The legal page's title stays, because it is the page's title.
  - Breadcrumbs, authors and the page-level dates stay too, because the sections read them from the page.
  - `showWhen` gained `all` and `falsy` for this.
- **`PAGE_BODY=off`** makes the website render the old templates, whatever the body. It is the parity check's other side and a way back without touching data.
- **Checked on a fresh copy of the dev database (108 pages, 2026-12-09):**
  - **Parity:** the pages were crawled before the move, then crawled after it, rendered from their bodies. 100 of 100 URLs match, with no accepted differences. The `<main>` of `/knowledge` and `/archive` with `?tag=` and `?page=` also matched.
  - **Dates:** every page's and version's dates, statuses and latest flags were byte-identical after `write` and after `undo write`.
  - **Saving:** a moved page of each template saves through Payload as before.
- **Query cost:** until Phase 4 removes the old fields, a moved page holds its content twice. Its API response is about twice the size (the largest article grows from 203 KB to 398 KB) and its query takes 2-6 ms longer (24-37 ms in all). The website caches these responses.

## 7. Phase 4a: page types as data (built 2026-12-10)

**The collection** (`page-types`, per site; `collections/PageTypes.ts`). Anyone can read it, because the website reads a page's type with the page. Only super-admins can change it, in Payload's admin screen for now.

- **Name and key.** The key (`insurance`) is unique per site and stands in for a template name in code and filters.
- **What its pages do** (switches, `PAGE_TYPE_FEATURES`):
  - **Articles:** listed in hubs, archives and related articles; sitemap article priority; AI writes them; the Authors, state, last-updated, story tags and AI topic fields.
  - **Carrier reviews:** the Carrier review tab; carrier cards pick from them.
  - **Homepage:** the page lives at `/`, can't be duplicated, and New page leaves the type out once the site has one.
- **Defaults** for the page settings a page leaves empty: page style, schema type, block context and structured data.
- **Sections it can use:** what "Add block" offers in the studio. Empty means every section. Sections already on a page stay editable.
- **Starts from:** the page New page copies by default (a page marked "Use as a template").
- **New sites** get the starter types (`STARTER_PAGE_TYPES`, `hooks/pageType.ts`).

**Pages:**

- **`pageType`** is a relationship, checked as required. It is required in the schema in 4b.
- **`typeFeatures`** is virtual: the type's switches, read with the page. Show rules test it with the new `includes` and `not` rules, so the studio, its AI helpers and Payload's admin all work the same way, live.
- **`template`** is hidden and kept in step by `syncPageType`: a page saved with a type gets the template of the same key, and one saved with only a template (older code, imports, tests) gets the type of that key. A custom type has no template.
- **Structured data** (`structuredData`) is a new page setting: Article (with its research Dataset), Web page, About page, Collection page or None. It reproduces each old template's JSON-LD exactly.
  - *Changed 2026-12-21 (fix/site-structured-data), no longer the legacy JSON-LD:* no Dataset next to an Article (it described no dataset); an Article's image is its share image, else its Hero image, and is left out when there is none (not `[]`); a breadcrumb without a link is the page itself (it was the site root); relative breadcrumb links use the site's origin; the home page gets a WebSite (name, URL, publisher → the Organization); carrier cards' Product is named "GEICO Auto Insurance" (was "Auto Insurance"), with a Brand, no Offer (an average premium is not a price on sale) and no made-up `@id` on its rating. The parity check reports these as JSON-LD differences against the old site.
  - *Changed 2026-12-21 (feature/page-schema-and-code):*
    - Breadcrumbs start with **Home** (the site root), unless the first crumb already is the home page.
    - A carrier review page is an **Article** (the carrier type's default; migration `20261221_185452` moves existing carrier types from None). It gets **one Product**, built from the carrier API for the carrier the page is about (`lib/carriers/pageProduct.ts`: its rating and reviews, pros and cons from the page, its logo from its own card). Carrier cards render no JSON-LD: a page listing ten carriers no longer has ten Products.
    - People (authors, reviewers) carry their own job title (else their role on the page), `sameAs` (LinkedIn, X) and an `@id` (`<author page>#person`).
    - *Added 2026-12-22 (feature/author-works-for):* an author's **Works for** (name, website) on their Profile tab: set for an outside expert (e.g. John Marshall, Triple-I), it is their `worksFor` instead of the site's Organization.
    - **Extra JSON-LD** (`extraSchema`, SEO → "Structured data & code"): any editor may add JSON-LD (plain JSON or `<script type="application/ld+json">` blocks), e.g. a HowTo or VideoObject. It is checked on save (`parseJsonLd`, `@adstia/sdk/json-ld`) and added after the page's own. To replace the page's own, set Structured data to None.
    - **Page head code** (`headCode`): `<script>`, `<meta>`, `<link>`, `<style>`, `<noscript>` added to this page's `<head>`, after the site's head code (Site settings → Head). Only the site's admins may set it: field access `siteAdminField`, enforced by Payload (an editor's value is dropped; the studio shows it read-only). Not run in a preview. A page an editor duplicates starts without it.

**Website:**

- **Settings:** each one comes from the page, then its type's defaults (`bodySettings`, `structuredDataOf`), then for an unpopulated type the old template.
- **"Of the same type"** compares type keys (`pageTypeKey`): related articles, listings, and the Article archive's new "Only pages of type" (`onlyType`, replacing `onlyTemplate`).
- **The SDK** lists articles and marks sitemap entries by the type's Articles switch (`pageType.article`). Carrier card pickers use `pageType.carrierReview`.
- **A page of a type without an old template** is built from its sections, even with none.

**Studio:**

- **Content types are the site's page types**, by name. A content type value is the page type's id: in the list, its filter, New page, Duplicate and AI.
- **AI** writes pages of article types, as a carrier review for a carrier review type. Older callers may still name a type by its key (`resolveContentType`).

**Migration** `20261209_185702_page_types`:

- adds the collection, `pageType`, `structuredData` and the archive's `onlyType`;
- gives every site the seven types with its templates' behaviour and defaults;
- points every page, version and archive block at its type.

It drops nothing; the generated SQL also removes `template`'s default.

**Checked on a copy of the dev database after the Phase 3 move:**

- **Parity:** 100 of 100 URLs match the crawl taken before Phase 3 (`<main>`, title, meta, canonical, JSON-LD), with no accepted differences. The `<main>` of `/knowledge` and `/archive` with `?tag=` and `?page=` matches, and the sitemap is the same.
- **Studio** (browser):
  - New page lists the types and starts on Insurance guide;
  - a custom "Landing page" type with two allowed sections creates a page whose editor shows its type, has no Authors or Carrier tab, and offers only those two sections;
  - a carrier review shows its Carrier review and Authors tabs, and a legal page neither.
- **Tests:** integration tests for the starter types, keeping type and template in step, features, queries by switch, the homepage path, a custom type, a page without a type, and access.

**Left for 4b:**

- Remove `template`, the old content fields, the old templates and `TEMPLATE_BODY_SETTINGS`, and make `pageType` required.
- The AI page builder still fills the old article fields (it should write a body).
- Author pages list insurance guides by key, the old Storyblok rule; carrier reviews have authors too, so widening it would change those pages.

**Note on `pages:to-body undo`:** after an undo, running `write` again gives the body the old fields' new row ids, so anchors made from ids change. Restore from a backup instead when anchors matter.
