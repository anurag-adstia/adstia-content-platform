# Design: Replacing Storyblok with Payload CMS on affordableplans.net

| | |
| --- | --- |
| Status | **Proposed**, waiting for approval |
| Scope | affordableplans-payload (a Next.js app with Payload in the same codebase) |
| Decision already made | One codebase. Payload serves only affordableplans.net (2026-12-04) |

## 1. Goal

Replace Storyblok with Payload as the content source for affordableplans.net. Visitors should see no change: same URLs, same HTML structure and design, same SEO metadata, same tracking. Editors get a Storyblok-like experience: structured blocks, drafts, visual live preview.

**Success criteria**

1. Every one of the 112 current Storyblok stories renders from Payload, matching the Storyblok version (checked automatically, §9).
2. There are no Storyblok packages, API calls or tokens left in the codebase.
3. Editors can create, preview and publish every page type without a developer.
4. Publishing a page updates the live site within seconds, without a redeploy.
5. The codebase is ready for AI-generated draft pages (§11), with no structural changes needed.

**Non-goals:** redesigning the site, changing URLs, moving carrier ratings data (the `DATABASE_URL` Postgres) into Payload, and supporting other sites.

## 2. Current state

What exists on the open branches, and what's wrong with it:

| Area | State | Problem |
| --- | --- | --- |
| Payload setup | Merged (`main`) | Fine |
| Content models | `feature/payload-storyblok-content-models` (unmerged) | Sound, but verified only with throwaway scripts, not committed tests |
| serverURL / .gitignore fix | `fix/payload-server-url` (unmerged) | Bugs introduced by the setup PR |
| Frontend + live preview | `feature/payload-frontend-live-preview` (unmerged, stacked) | Renders Payload by **converting it back into Storyblok JSON** and going through the Storyblok SDK. That's a workaround, not the destination |
| Storyblok coupling | 10 data-fetching call sites, 50 files import Storyblok SDKs, 46 components use Storyblok rendering helpers | The real migration work hasn't started |
| Tests / CI | None | Nothing protects against regressions |
| DB migrations | None (dev schema push only) | Can't deploy to production safely |
| Env config | Unvalidated `process.env` reads | A misconfiguration like the `serverURL` bug fails silently |
| Media storage | Local disk | Lost on every deploy on serverless hosts |
| Caching | None for Payload reads (every request queries 5 collections) | Slow and expensive at scale |

**Decision on the existing frontend branch:** keep its draft-mode routes, the Live Preview config and autosave. Drop the Storyblok-JSON converter (`toStoryblok.ts`, `lexicalToStoryblok.ts`) when native rendering (§6) lands.

## 3. Target architecture

One Next.js app with two route groups and strict internal layers. **Only the CMS data layer talks to Payload, and only the renderers know about blocks.**

```
src/
├── app/
│   ├── (frontend)/                 # public site: routes only, no data logic
│   │   ├── [[...slug]]/page.tsx    # resolve path → template
│   │   ├── next/preview/…          # draft mode on/off
│   │   └── api/revalidate/…        # (if needed) on-demand revalidation endpoint
│   └── (payload)/                  # Payload admin + REST/GraphQL (generated)
│
├── payload/                        # everything that DEFINES the CMS
│   ├── payload.config.ts
│   ├── collections/                # Pages, InsurancePages, CarrierPages, LegalPages, Authors, Media, Users
│   ├── globals/                    # SiteNavigation, SiteSchema
│   ├── blocks/                     # block configs (schema only)
│   ├── fields/                     # reusable field factories (link, seo, hero, …)
│   ├── access/                     # access-control functions
│   ├── hooks/                      # revalidation, publish dates, slug normalisation
│   ├── jobs/                       # background tasks (AI generation later)
│   └── migrations/                 # committed DB migrations (production)
│
├── cms/                            # the ONLY module the frontend uses to read content
│   ├── client.ts                   # getPayload() singleton
│   ├── queries/                    # getPageByPath, getNavigation, getSiteSchema,
│   │                               # listArticles, getAuthorArticles, getSitemapEntries
│   ├── cache.ts                    # cache tags + helpers
│   └── types.ts                    # re-exports from payload-types.ts
│
├── components/
│   ├── templates/                  # one per page type: InsurancePage, CarrierPage, …
│   ├── blocks/                     # one renderer per block: FaqBlock, SimpleTableBlock, …
│   │   └── BlockRenderer.tsx       # registry: blockType → component
│   ├── rich-text/RichText.tsx      # Lexical → JSX (+ embedded blocks via BlockRenderer)
│   ├── layout/ ui/ quiz/           # existing, made CMS-agnostic
│
├── env.ts                          # zod-validated environment (server/client split)
└── lib/                            # non-CMS utilities (carrier DB queries, tracking, …)

scripts/migrate-storyblok/          # one-off content migration (§8), not shipped in the app bundle
tests/                              # unit, integration, e2e (§9)
```

**Dependency rules** (enforced with ESLint `no-restricted-imports`):

- `app/(frontend)` and `components/` must never import `payload` directly. They go through `cms/`.
- `payload/` must never import from `components/` or `app/`.
- `components/blocks/*` receive typed props (`FaqBlock` from `payload-types.ts`). There's no `any` and no Storyblok shapes.

The CMS code (collections, globals, blocks, fields, access) lives in `src/payload/` (moved there in P0 with no behaviour change).

## 4. Core flows

### 4.1 Page request

```
Request /car-insurance/types/gap-insurance
  → proxy.ts (adds x-url header)
  → (frontend)/[[...slug]]/page.tsx
      → cms.getPageByPath("car-insurance/types/gap-insurance", { draft })
          → cached lookup (tags: page:<collection>:<id>, path:<fullSlug>)
          → Payload Local API: one query per page collection, published only unless draft
      → no match → notFound()
      → match → templates[page.collection] (e.g. InsurancePageTemplate)
          → BlockRenderer for each block, RichText for each rich-text field
  → generateMetadata uses the same cached lookup (no second query)
```

Path resolution uses a single index. Each page collection keeps a unique `fullSlug`. A `pathIndex` lookup checks all page collections in parallel and returns the first match; the order is fixed and documented. Duplicate `fullSlug` values across collections are prevented by a `beforeValidate` hook that checks the other page collections.

### 4.2 Publishing and cache invalidation

Built in P1. Tags are defined once in `src/payload/cacheTags.ts`; `src/cms` tags every cached read
with them, and the hooks in `src/payload/hooks/revalidate.ts` invalidate them.

```
Editor publishes, unpublishes, or deletes a live page (any page collection)
  → revalidateTag("cms:pages", { expire: 0 })      every cached page lookup and the sitemap
Media created, changed or deleted
  → revalidateTag("cms:pages", { expire: 0 })
Site navigation / Organization schema published or unpublished
  → revalidateTag("cms:global:<slug>", { expire: 0 })
Draft saves and autosaves (live content unchanged)
  → nothing
```

- **Coarse on purpose.** A page shows other documents (bylines, media, related-article cards,
  links), so any live change invalidates all page lookups; pages re-read lazily on their next
  visit. At hundreds of pages and a few publishes a day this is cheap and never leaves a stale
  page. Revisit with per-document tags only if page count or publish rate grows a lot.
- **`expire: 0`**, not the `"max"` profile: the next visitor gets fresh content rather than a stale
  copy while it rebuilds, so editors see their publish immediately.
- **Detecting "live changed".** Payload's afterChange arguments cannot tell an autosave on a live
  page from an unpublish (both arrive as published → draft, and `previousDoc` is the latest
  draft). The hooks read the live record before (beforeChange) and after (afterChange) the save
  and act only when it went live or stopped being live.
- **Outside Next.js** (Payload CLI, scripts) there is no cache to invalidate; the hooks log and
  continue, and cached reads expire after 1 hour anyway. Bulk imports pass
  `context.skipRevalidation` and must invalidate once at the end (see §8).
- **Multiple servers:** the Next.js cache is per server unless a shared cache handler is
  configured. Needed only if production runs more than one instance (open question 1).

### 4.3 Draft preview and Live Preview

Kept from the current branch:

- `/next/preview?path=…` checks the Payload session, turns on Next draft mode and redirects. `/next/exit-preview` turns it off.
- In draft mode, `cms/` queries with `draft: true` and skips the cache.
- The admin's Live Preview iframe loads the page in draft mode. `RefreshRouteOnSave` refreshes it after every autosave (800 ms).

### 4.4 AI page generation (future, designed for now)

```
Editor or external system → POST /api/ai/generate-page (auth: API key of the "ai-agent" user)
  → payload.jobs.queue("generatePage", input)   ← returns immediately
Worker (payload jobs:run, same codebase)
  → Claude call with tool schema = JSON Schema of the allowed blocks
  → validate output against payload-types → create DRAFT document
  → editor reviews in Live Preview → publishes
```

The `ai-agent` role can create and update drafts. It can't publish, delete, or touch users or globals.

## 5. Content model

The models on `feature/payload-storyblok-content-models` stay as they are; the field-by-field reference is `docs/storyblok-to-payload.md`. Two changes:

1. **Cross-collection `fullSlug` uniqueness**, through a hook (§4.1).
2. **A `pathIndex`-friendly index** on `fullSlug` + `_status` in every page collection.

## 6. Rendering (replaces the Storyblok-JSON converter)

- **`BlockRenderer`:** a typed registry of the form `{ [K in BlockSlug]: React.FC<BlockProps<K>> }` (`src/components/blocks/`). The type is exhaustive (since the Home/About PR, when the last block, `homeHeroSection`, was ported): TypeScript fails the build if a block has no renderer, and `tests/unit/rendering/blockRegistry.test.ts` checks the same against the block configs. A stored block of an unknown type (e.g. left over from an older schema) shows a dashed placeholder in development and renders nothing (with a logged error) in production.
- **Block components: one view, two mappers.** Each component's markup moves into a *view* with neutral props (`HeroSectionView`, `ArticleLayoutView`, `PageSectionView`, `TabsView`…; rich text arrives already rendered, as a slot). The existing Storyblok component becomes a thin mapper from Storyblok JSON onto the view, and the native block (`src/components/blocks/`) a thin mapper from Payload's typed data. The markup exists once, so the two paths cannot drift, and P5 deletes the Storyblok mappers. Checked by rendering real Storyblok pages on `main` and on the branch: the HTML must be identical (class order aside).
- **`RichText`:** a small server-side Lexical renderer of our own (`src/components/rich-text/RichText.tsx`), not `@payloadcms/richtext-lexical/react`. Payload's converters add wrapper elements and classes and render list items differently; the site's CSS targets the HTML that `storyblok-rich-text-react-renderer` produced. So the renderer reproduces that HTML exactly: plain `p`, `h1`–`h6`, `ul`/`ol` with each `li`'s text in a `<p>`, `blockquote > p`, `hr`, `br`, `img`, `b`/`i`/`s`/`u`/`code`/`sub`/`sup`, and `a` with `href` and `target`; empty paragraphs render nothing. The contract is pinned by `tests/unit/rendering/RichText.test.tsx`. Embedded blocks render through `BlockRenderer`. Links resolve internal documents to `/<fullSlug>`. Being a server component, it also removes K2.
- **Field-shape helpers** (`src/lib/content/`) replace Storyblok idioms: `linkHref(link)` instead of `getStoryblokHref`, `mediaUrl(media)` instead of `asset.filename`, `pagePath(fullSlug)`, and `buildPageMetadata(doc)` for `generateMetadata`; `carrier_config.carrier` stays as before.
- **Rollout:** while templates were being ported, the page route fell back to the Storyblok-JSON converter for page types without a template, or pages using a block without a renderer, so each PR could merge on its own. With every template and block ported, the converter (`src/lib/payload/`) and that check are removed: a Payload page always renders with its template (`renderTemplate`), and the layout builds its JSON-LD from the Payload document (`buildPageSchemas`, the same schemas the Storyblok layout output for every page: Article and Dataset, Person, AboutPage, CollectionPage, WebPage, BreadcrumbList).
- **Porting order** follows a block inventory of the live Storyblok content (112 stories). Insurance pages (85) use nearly every block, including carrier cards on 84, so they go native only when the last of these lands:
  1. Insurance template and its structure: hero, breadcrumbs, bylines, table of contents, content sections, sources, page sections, logo carousel, tabs, button, related articles (from a cached CMS query). ✅
  2. Content blocks: quick facts, FAQ, CTA box, simple table, accordion, illustrated card, pros/cons, cards. (Legal pages go fully native here.) ✅
  3. Charts and the insurance calculator. ✅
  4. Carrier cards (fixes K1, K4). Insurance pages go fully native. ✅
     Carrier data (stats, reviews, quotes, state prices) comes from the carrier API (`NEXT_PUBLIC_SERVER_URL`). `src/lib/carriers/` holds the requests (cached for an hour on the server), the JSON-LD builders and the card helpers, shared by both paths. Native carrier blocks are async server components: they fetch on the server and pass the data to the card view, so the browser renders the same card and does not fetch again. The views keep a browser fetch only as a fallback for when the server had no data.
  5. Templates: Carrier ✅, Home ✅, About ✅, Author ✅, Knowledge ✅, Archive ✅; converter removed ✅.
     Listings read one cached list of published articles (`getListingSources`) and select from it with the Storyblok query rules (`src/lib/content/listings.ts`): newest first publish first; Archive and Author list insurance pages only, Knowledge any tagged article; Author skips "exclude…" tags. Unlike Storyblok's draft-version API, drafts are never listed (the live site listed 2 never-published stories).
     Insurance and carrier pages share one template (`ArticleTemplate`). A carrier page differs only in its page context (`isCarrierPage`, no state), its related articles (other carrier pages) and `itemType="https://schema.org/Article"` on its `<article>`, as on Storyblok.
     Home and About are page types of the `pages` collection (`SitePageTemplate`, chosen by `pageType`). As on Storyblok their blocks get no page context, not even the page's product type. The About hero shows breadcrumbs only (no bylines or dates); its section rows render with `SectionWrapperView`, shared with the Storyblok `sectionsWrapper`. The hero mapping is shared by every template (`PageHero`).

### 6.1 Intentional differences from the Storyblok output

The native rendering matches the Storyblok HTML except for these deliberate changes (each covered by a unit test):

| Change | Before | After | Why |
| --- | --- | --- | --- |
| Links to the homepage | `/home` | `/` | `/home` is not the canonical URL |
| Link anchors | dropped | appended (`/faq#claims`) | the editor's anchor field was ignored |
| Links that open in a new tab | `target="_blank"` | adds `rel="noopener noreferrer"` | security and performance best practice |
| Legal page "Last updated" | time the page was last saved | the page's `lastUpdated` field, falling back to the last save | after migration every page would otherwise show the migration date; P3 copies Storyblok's `updated_at` into `lastUpdated` |
| Article "Updated at" (insurance, carrier) | the story's `updated_at` (the page route overwrote `lastEditorialUpdate` with it) | the page's `lastEditorialUpdate`, falling back to the last save | an editor-set date now shows; P3 keeps each story's `updated_at` as the document's `updatedAt`, so pages without one (96 of 98) show the same date as before |
| Insurance calculator call to action | the link's raw `cached_url` (a story link became a relative URL without a leading `/`) | resolved like every other link (`/<fullSlug>`), still `/` when empty | bug; all 4 live calculators leave it empty, so nothing changes today |
| Related articles | fetched from Storyblok on every request | a cached CMS query (insurance pages for insurance pages, carrier pages for carrier pages, as before) | same selection rules (`getRelatedArticles`); manual picks match by Storyblok UUID |
| Absolute SEO image URLs (e.g. SVG) | prefixed with the host (`https://hosthttps://…`) | used as is | bug in the old metadata code |
| Detailed carrier card "Best for" tags | lines of the first list item only | lines of every list item | Payload shows the field as a list; all live cards have at most one item, so nothing changes today |
| Logo carousel images | `next/image` (unoptimized) with `data-nimg="1"` | a plain `img` with the same attributes, without `data-nimg` | fixes K4; same rendering (both paths) |

Verified on a real server: a legal page and an insurance page rendered natively and through the converter differ only in the rows above (and in empty values the converter invents for empty fields, which Storyblok does not output either: empty rich-text wrappers, `"description":""` in a carrier card's JSON-LD when the carrier page has no meta description, and the space above an about-page section's text when the section has no subheadline: the converter turns the empty subheadline into an empty document, which counts as set). For carrier cards, the HTML is compared after splicing the streamed Suspense content back into place (cards render behind Suspense, so their HTML arrives after `</main>`).

**Kept as is, on purpose** (behaviour of the live site that looks unintended; changing it is a content decision):

- **Tabs open the first tab** (decided: keep). All 84 tab blocks have "Default tab" = 2, but Storyblok stored it as text and the component only read numbers, so the first tab has always opened.
- **Only content sections pass the page's product type to embedded blocks.** Rich text inside FAQs, accordions, tabs, cards, quick facts, tables, sources, chart descriptions and page-section intros renders with `nestedContext(context)`, which drops the product type (and `isCarrierPage`), as the Storyblok renderer did. This matters for the small carrier cards in tabs and page-section intros: their button keeps going to the carrier page, not the quiz. The page's state (`stateList`) is kept at every depth: the Storyblok insurance page set it on every component, and carrier cards on state pages (15 pages) use it to show that state's quotes and reviews. Carrier card wrappers pass their context to their cards unchanged, as the Storyblok wrappers did.
- **Storyblok visual-editor attributes** (`data-blok-c`, `data-blok-uid`) are kept on the Storyblok path: published Storyblok content includes `_editable`, so they are in the live HTML. Native output has none.
- **The hero disclaimer shows only on hero-3 and hero-4, and only when the hero also has a button.**
- **The sources section never shows its author box:** no template ever passed it an author.
- **Carrier pages do not pass their state to blocks.** All 10 live carrier pages have state TX set, but the Storyblok carrier template (unlike the insurance one) never passed it on, so their carrier cards show national reviews and quotes. Passing it would change what those pages show.

### 6.2 Known existing issues to fix in P2

These bugs were inherited from affordableplans-net. The components are byte-for-byte copies of that code, so they also happen on the live site today. They are fixed when each component is ported, not patched beforehand.

| # | Issue | Where | Cause | Fix in P2 |
| --- | --- | --- | --- | --- |
| K1 | Hydration mismatch: the server sends the carrier logo, the browser builds the carrier name instead, and React rebuilds that part on the client | `components/bloks/CarrierCardSmall.tsx` (logo block, ~line 150) | Carrier cards inside Storyblok rich text are rendered by the client-side rich-text renderer. On the server it picks the server card (which fetches the data); in the browser it picks the client card, which starts without data | **Fixed for native pages:** rich text renders on the server and carrier blocks fetch there and pass the data as props. Checked in Chrome on a native insurance page with every carrier card: no hydration errors and no browser fetches (the same page through the converter: 5 hydration errors). Same on a native homepage with carrier cards in a page section (through the converter: hydration errors and browser fetches). Pages still served from Storyblok keep the issue until they render natively (P5) |
| K2 | Hydration mismatch in rich text: plain text on the server, text wrapped in `<span>` in the browser | `components/ui/RichTextRenderer.tsx`, called from `CarrierCardSmall.tsx` (~line 182) | Storyblok rich-text renderer output differs between server and client | Removed by the new Lexical `RichText` renderer (§6), which renders the same way on both sides |
| K3 | `TypeError: window?.clarity is not a function` | `components/ClarityTracker.tsx` line 10 | `?.` checks `window`, not whether the Clarity script has loaded (it isn't loaded on localhost) | Call `window.clarity?.(…)` and type `window.clarity` |
| K4 | Next.js warning: image width or height changed without the other | Carrier logos from R2 on the homepage | The logo carousel's `next/image` is 120×36, and the global `img { height: auto }` rule gives each logo its own height (24–33px), which Next reports | **Fixed:** the carousel uses a plain `img` (it was unoptimized anyway), so the logos look the same. 7–8 warnings per page before, none after. One warning remains on some carrier pages: a hero highlight icon is a 2099×185 screenshot shown in a 24px icon slot (content to fix in Storyblok/the CMS, not code) |

P2 is not done until the homepage and one page of each type load in development with no hydration errors or uncaught exceptions in the browser console.

## 7. Platform concerns

| Concern | Design |
| --- | --- |
| Environment config | `src/env.ts` with zod: `PAYLOAD_SECRET`, `PAYLOAD_DATABASE_URL`, `PAYLOAD_PUBLIC_SERVER_URL`, `S3_*`, … The app fails at boot with a clear message when something is missing or wrong |
| Database | Dev: schema push. Production: committed migrations in `src/payload/migrations`, applied by `payload migrate` before the new build goes live. `migrate:create` is required in every PR that changes the schema (CI check) |
| Media | `@payloadcms/storage-s3` pointed at Cloudflare R2 (the site already serves assets from R2). Local disk only in development |
| Caching | Tag-based cache in `cms/cache.ts`; invalidation through hooks (§4.2) |
| Security | Admin behind Payload auth. Roles: `admin`, `editor`, `ai-agent`. Public REST reads published docs only. Draft mode needs a Payload session. CSRF and serverURL come from `PAYLOAD_PUBLIC_SERVER_URL` |
| Observability | Payload logger. Migration and job runs write structured reports. Errors in `cms/` are logged with the path and collection |

## 8. Content migration (Storyblok → Payload)

A one-off but **re-runnable** tool in `scripts/migrate-storyblok/`, built as an ETL pipeline:

```
extract/   Storyblok CDN API (published + draft), stories + assets → JSON snapshot on disk
transform/ pure functions, one per component (snapshot → Payload input), unit-tested
            richtext.ts: Storyblok richtext → Lexical (incl. blok nodes)
load/      Payload Local API, idempotent upsert keyed by storyblokUuid / storyblokAssetId
            pass 1: media (download from Storyblok, upload to R2, dedupe by asset id)
            pass 2: authors, then pages without references
            pass 3: references (authors, carrierReference, related articles, internal links)
            runs with context.skipRevalidation; invalidates "cms:pages" once at the end
verify/    counts per type, field-level diffs, every page renders (HTTP 200), report.md
```

- `--dry-run` (transform and validate, write nothing), `--only=<slug>`, and `--since=<date>` for the final delta.
- Every warning (unknown component, missing asset, empty select value, text colour marks) goes into the report. Nothing is dropped silently.
- It works from a snapshot, so the result is reproducible and Storyblok isn't called during the load.
- **Chart values:** Storyblok stores them as text and the charts show the text verbatim; Payload stores numbers. All 465 live values convert to a number and back unchanged, so the native charts show `String(value)`. The transform must report any value that does not (e.g. "1,200" or "10.50") instead of silently changing it.
- **Empty select values that Storyblok renders differently from a missing one:** a cards block (`cardsWrapper`) with `cardsStyle` missing renders solid cards, but with `cardsStyle: ""` (a cleared select) it renders bordered cards, and one live homepage block has `""`. Payload stores both as empty, which renders solid, so the transform must write `"border"` for `""`. The same check applies to every select whose component compares against a value instead of falling back on an empty one.
- **Dates readers see:** each story's `created_at`/`updated_at` become the document's `createdAt`/`updatedAt` (written straight into the table after saving, since Payload stamps every save), `first_published_at`/`published_at` become `firstPublishedAt`/`publishedAt`, and legal pages get `updated_at` in `lastUpdated` (the live legal page always showed it). Articles keep their own `lastEditorialUpdate` (set on 2 of 98): related-article cards and their recency score read it, falling back to the first publish date, exactly as on Storyblok; the page itself falls back to `updatedAt` (§6.1).
- **Never-published stories** (4: `test`, `car-insurance/car-insurance-duplicate`, `insurance-companies/geico`, `authors/nikhil`) were reachable on the live site, which reads Storyblok's draft content, but look like tests and duplicates. They are loaded as drafts; publish any that should stay.
- **Links whose story ID no longer exists** (117, mostly an old ID of the car insurance hub and the "companies" folder) are resolved by their stored path, which is what the live site's link pointed to. A link to a page that does not exist stays a URL.
- **Text colour** (`textStyle` marks, 1,333) becomes the Lexical text style (`color: #077DFF;`), which `RichText` renders as the same `<span style="color:…">` around the formatting. Empty and `inherit` colours (680) are dropped: they rendered an empty `<span>` and change nothing on screen. The one emoji node becomes its character.
- **Quotes and list items with several paragraphs** (15) become one paragraph with line breaks (Lexical cannot hold paragraphs there). A heading inside a quote (the 6 "Quick Answer" boxes) becomes the quote's bold first line. Empty list items are dropped, as Storyblok did not show them. The two images inside paragraphs become top-level images.
- **Block and array-item ids** keep the Storyblok `_uid` (the carrier cards' `#reviews-<id>` anchors use it). Payload needs them unique, and copied stories share 1,836 of them, so a shared `_uid` gets the story id (and a counter when a story repeats it). The same snapshot always gives the same ids, so re-runs update the same rows.
- **Link targets:** any target that opens another window (`_blank`, and also `_new`) becomes "open in new tab".
- **Chart colours from Storyblok's colour picker** (83, on 22 pages) are kept as hex values. The live site could not read the picker's value and showed the default colour; the charts now show the picked one (`#85B6FF` where `#CFE0FF` showed, `#0067FF` where `#2563EB` showed).

**Parity result** (all 106 published pages, migrated site vs Storyblok, normalised HTML): every remaining difference is one of the above, the JSON-LD logo URL (Payload media instead of the Storyblok CDN; absolute once media is on R2), the "Updated at" date of the one article with its own editorial date, or a link that now points to the page's current URL instead of an outdated or relative one.

**Layout JSON-LD** (`buildPageSchemas`, all 106 pages against the Storyblok layout's): identical apart from image URLs (Payload media) and these intended changes:
- Breadcrumb URLs are no longer doubled (Storyblok output `https://affordableplans.net/https://affordableplans.net/car-insurance` for absolute links), have no trailing slash on folder start pages (`/car-insurance`, the real route), and point to the page's current URL. A breadcrumb without a link still points to the site root.
- Legal pages' `dateModified` is the date the page shows (the story's last save time, §6.1), not the content's unused `lastUpdated` value (only the disclaimer had one).
- A collection page without a meta description has no `description`, instead of `""`.
- `health-insurance/marketplace-vs-employer-coverage` credits its author and editor (John Marshall); the Storyblok layout did not resolve them and fell back to the organization.

## 9. Testing strategy

| Layer | Tool | What it covers |
| --- | --- | --- |
| Unit | Vitest | Migration transformers (one fixture per component, taken from real Storyblok JSON), rich-text conversion, link and media helpers, slug normalisation |
| Integration | Vitest + Postgres (docker, throwaway DB per run) | Payload config boots; collections create and read deeply nested content (§5 cases); access control; publish-date and revalidation hooks; `cms/` queries |
| Parity (migration gate) | Playwright | For each of the 112 paths: render the Storyblok version and the Payload version, then compare normalised DOM text, headings, links, image count and JSON-LD. Any difference fails the build |
| E2E smoke | Playwright | Admin login, create a page, live preview updates, publish, the page appears on the site |
| CI | GitHub Actions | `tsc`, ESLint (no new `any` in `cms/`, `payload/` or `components/blocks`), unit, integration, migration check; parity runs on demand |

## 10. Delivery plan

Each phase is one or more small PRs into `main`. There are no long-lived stacked branches. A phase is done when its acceptance criteria pass in CI.

| Phase | Deliverables | Acceptance criteria |
| --- | --- | --- |
| **P0 Stabilise** ✅ | Merge the content models and the fix; move Payload code to `src/payload/`; `env.ts`; Vitest + integration harness; CI; baseline migration; R2 storage adapter | CI green; boots with a validated env; baseline migration applies on an empty DB; integration tests cover create/read of every collection |
| **P1 CMS data layer** ✅ | `cms/` queries; cache tags; revalidation hooks; draft mode and Live Preview (from the current branch, rebased); cross-collection slug uniqueness | Integration tests for each query; publish invalidates the right tags (tested); preview shows drafts only to logged-in users |
| **P2 Native rendering** ✅ (every block has a renderer, every page type a native template; the converter is removed) | `BlockRenderer`, `RichText`, block components ported, templates for all 8 page types; Storyblok-JSON converter removed; known issues K1–K4 fixed (§6.2) | Every block has a renderer (type-checked); test pages for each type render; visual check against Storyblok for representative pages; no hydration errors or uncaught exceptions in the browser console |
| **P3 Migration tool** (tool done: `npm run migrate:storyblok`) | ETL pipeline (§8) with dry-run and report | Dry run on all 112 stories: 0 errors, warnings reviewed; full run on staging; **parity suite passes for all 112 paths** |
| **P4 Site-wide data** | Navigation, site schema, sitemap from Payload (listings: done in P2) | Header, footer, JSON-LD and sitemap identical to production (parity suite) |
| **P5 Cutover** | Content freeze in Storyblok → delta migration → deploy → remove Storyblok packages, env vars and code | 0 imports of `@storyblok/*`; production smoke tests pass; rollback rehearsed |
| **P6 AI drafts** (later) | `ai-agent` role, jobs queue, generation job | Generated pages are drafts, validated against the schema, and previewable |

**Rollback (P5):** the Storyblok-backed build stays deployable until 2 weeks after cutover. Rolling back means redeploying the previous build. The Storyblok space is left untouched (read-only) until then.

## 11. Decisions

| # | Decision | Alternatives considered |
| --- | --- | --- |
| D1 | One Next.js codebase for site and CMS | Separate repos or a monorepo: rejected, single site (2026-12-04) |
| D2 | Native rendering from Payload types; the Storyblok-JSON converter is removed | Keep the converter permanently: rejected, it keeps the Storyblok SDK and `any`-typed data forever |
| D3 | Storyblok field names kept in the schema | Clean renames: rejected for now, because it would double the migration and rendering work. Renames can follow later with Payload migrations |
| D4 | Tiered rich-text editors (full/mid/leaf) instead of recursive blocks | Recursive: not supported by Lexical (type generation, import map and admin schema map recurse forever) |
| D5 | Re-runnable ETL from a snapshot, upsert by Storyblok UUID | One-shot script: rejected, because it can't be rerun or verified |
| D6 | Parity tests as the migration gate | Manual QA: rejected, because 112 pages × 8 templates is too many to check by hand |

## 12. Open questions (need an answer before P0)

1. **Hosting:** where does affordableplans.net run in production (Netlify, Vercel, a VPS)? This decides how migrations run, how the jobs worker runs, and how the cache is invalidated.
2. **Production database:** a new Postgres for Payload (e.g. Neon), or a schema in the existing database?
3. **Media:** may Payload use the existing R2 account? If so, which bucket?
4. **Content freeze:** who owns the Storyblok freeze window during cutover, and how long can it be?
5. ~~**Tabs default tab (P2):** honour the setting or keep the first tab?~~ Decided: keep the first tab (§6.1).
