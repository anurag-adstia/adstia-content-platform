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
4. **Page types as data:**
   - add the `pageTypes` collection; the studio reads it;
   - remove the template list, the type-specific fields and the old templates. This drops columns, so ask before running it on a shared database.
5. **AI:** generate any page type from its starter page and allowed blocks.

## 5. Phase 2: the generic page (built 2026-12-09)

- **`body`** ("Page sections", top of the Content tab) holds the page layout blocks and the homepage's sections (`PAGE_BODY_BLOCK_SLUGS`).
  - A page with sections is rendered by `PageBody` (`components/templates/PageBody.tsx`), whatever its template.
  - Pages without sections keep their template.
- **Settings** ("Page sections: settings", shown once the body has sections):
  - **Page style** (`pageStyle`): the wrapper. It sets the element, the class (`.legalPage` carries styles; the others are markers) and how the Hero block is wrapped, each as its old template rendered it.
  - **Schema type** (`schemaType`): the wrapper's microdata type.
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
