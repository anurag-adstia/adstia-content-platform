# Adstia Content Platform: Architecture Design

Status: **Built through phase 6** (see §14). This is the overview; each feature has its own document (§16).
First written: 2026-12-06. Updated: 2026-12-19.
Repo: **`adstia-new/affordableplans-payload`** (§1.1).

---

## 1. Why we are building this

`affordableplans-payload` used to be one Next.js app that held Payload CMS and the affordableplans.net site together. That worked for one site. It no longer fit because:

1. **More sites are coming.** Other Adstia sites (for example medicare) will use the same CMS, so content, users and settings must be separated per site.
2. **Heavy background work.** AI page generation and bulk jobs should not slow down the website.
3. **More custom code.** We want our own editor experience: a Storyblok-style page builder, templates and AI tools. Payload alone doesn't give us that.
4. **Separate deploys.** Backend and frontend need to ship on their own schedules without breaking each other.

### 1.1 Where the code lives

The platform was built in a new repo, `adstia-content-platform` (`anurag-adstia/adstia-content-platform`), while the old app kept running. On 2026-12-18 it moved into `adstia-new/affordableplans-payload`:

- PR #20 removed every file of the old single app from `affordableplans-payload`. Its history is kept, so any old file can still be restored from an earlier commit.
- PR #21 merged the platform's full history into that repo. The files are the platform's, unchanged.

`origin` is now `adstia-new/affordableplans-payload`, default branch `main`. A local checkout may still be in a folder named `adstia-content-platform`, and the root `package.json` is still named `adstia-content-platform`.

### Goals

- One GitHub repo. The backend and frontend live in separate folders and deploy separately.
- Multi-site from day one.
- Editors can build a page from sections and templates in minutes, with live preview.
- AI can draft pages; a human always reviews and publishes them.
- A publish shows on the live site within seconds, and a failed cache refresh is retried, never lost.
- Every existing affordableplans.net page and URL renders identically after migration.

### Not in scope

- A drag-and-drop canvas editor. The editor is a block tree, property forms and live preview.
- An in-browser schema editor. Block schemas stay in code. (Page types are data; see dynamic-pages.md.)
- Replacing Payload. Payload remains the content store and admin.

---

## 2. Key decisions

| #   | Decision                                                                                                                                                                                                                                     | Why                                                                                                                                                                                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **Payload stays the CMS.** It owns content, admin UI, auth, drafts, versions and media.                                                                                                                                                      | Rebuilding these would take months and add nothing new.                                                                                                                                                              |
| D2  | **No separate backend service.** _Revised 2026-12-10: was "NestJS sits beside Payload" (`backend/api`). The outbox delivery and scheduled publish now run inside the CMS (§4.1), and AI runs in the CMS server (studio-ai.md)._              | One fewer service to deploy and keep in sync. Postgres locks make it safe to run several CMS instances.                                                                                                              |
| D3  | **One repo, with `backend/`, `frontend/` and `packages/` folders** (pnpm workspaces + Turborepo).                                                                                                                                            | Block schemas and types must be shared. One repo keeps them in sync with no package publishing. Each app still deploys on its own.                                                                                   |
| D4  | **Multi-site through a `site` field on every document,** using Payload's official multi-tenant plugin (`sites` is the tenant collection), not a separate database per site.                                                                  | One editor login works across sites, the admin gets a site switcher, and access rules isolate the data.                                                                                                              |
| D5  | **Payload block configs are the source of truth** (`backend/cms/src/blocks`). `packages/blocks` holds the Payload-free shared parts: slugs, nesting tiers and select values. Types come from `payload generate:types` into `packages/types`. | Blocks use Payload-only features (block references, rich text with embedded blocks, conditional fields, short table names) that a Zod schema can't express. The AI output schema is derived from the Payload fields. |
| D6  | **The page editor (the "studio") is a Storyblok-like visual editor inside Payload's admin,** as full-screen custom views at `/admin/studio`. _It was first built as a separate app, `frontend/studio`, then moved in (studio-in-admin.md)._  | Editors click a block in the live preview to edit it, which Payload's own edit view can't give. Payload still owns content, auth, drafts, versions and access. One fewer app to deploy.                              |
| D7  | **Publishing uses an outbox.** A Payload hook writes an event in the same database transaction, and the CMS's background loop delivers it.                                                                                                   | Revalidation gets retries. A publish never ends up half-done.                                                                                                                                                        |
| D8  | **REST, no GraphQL.**                                                                                                                                                                                                                        | One API style.                                                                                                                                                                                                       |
| D9  | **Redis is optional.** It holds AI tab attachments (encrypted) and a shared cache for studio reads. _Revised 2026-12-10: was required for BullMQ queues; there are no queues now._                                                           | The outbox table is the durable queue; scheduled publish uses Payload's jobs table.                                                                                                                                  |
| D10 | **The frontend reads data only through `packages/sdk`.**                                                                                                                                                                                     | The frontend never imports Payload or touches the database, so the backend can change without frontend rewrites.                                                                                                     |
| D11 | **Page types are data, and pages are built from section blocks** (dynamic-pages.md, approved 2026-12-09). _Replaces the fixed `template` list._                                                                                              | A new kind of page needs no code, migration or deploy.                                                                                                                                                               |

---

## 3. System overview

```mermaid
flowchart TB
  editor([Editor / Admin])
  visitor([Website visitor])

  subgraph FE["frontend/"]
    web["web: Next.js<br/>public sites, block renderer,<br/>studio preview (token in URL)"]
  end

  subgraph BE["backend/"]
    cms["cms: Payload on Next.js<br/>admin UI + studio + AI<br/>content REST API, auth, drafts"]
    bg["cms background loop<br/>(in the same server):<br/>outbox delivery, scheduled publish"]
  end

  subgraph DATA["Data"]
    pg[("PostgreSQL<br/>schema payload + schema ops")]
    redis[("Redis (optional)<br/>AI attachments, studio cache")]
    s3[("S3 media")]
  end

  cdn["CDN / hosting"]
  llm["LLM provider<br/>(OpenRouter)"]

  visitor --> cdn --> web
  editor --> cms
  cms -- "AI requests" --> llm
  web -- "sdk: read published content" --> cms
  cms -- "live preview iframe" --> web
  cms --> pg
  cms --> s3
  cms -- "afterChange hook writes outbox row" --> pg
  cms --> redis
  bg -- "poll outbox, run due jobs" --> pg
  bg -- "POST /api/revalidate (signed)" --> web
```

### Repo layout

```
affordableplans-payload/   (the local folder may still be named adstia-content-platform)
├─ backend/
│  └─ cms/            Payload 3 hosted in Next.js: admin, studio, AI, content REST API,
│                     background loop (src/background: outbox delivery, scheduled publish)
├─ frontend/
│  └─ web/            Next.js 16: all public sites, chosen by domain
├─ packages/
│  ├─ blocks/         block slugs, rich-text nesting tiers, select option values
│  ├─ ui/             block renderer shared by the web app
│  ├─ sdk/            client for the cms REST endpoints, studio schema types, signed revalidate client
│  ├─ types/          generated Payload types + shared DTOs
│  ├─ ops/            schema "ops" (Drizzle): outbox table, event types → cache tags
│  └─ config/         tsconfig, eslint, prettier, env validation helpers
├─ scripts/           check-boundaries.mjs (import rules below)
├─ docs/architecture/
├─ .github/workflows/ci.yml
├─ docker-compose.yml Postgres + Redis for local dev (media goes to local disk)
├─ netlify.toml       Netlify settings shared by the CMS and web builds
├─ pnpm-workspace.yaml
└─ turbo.json
```

Allowed import directions. `scripts/check-boundaries.mjs` enforces them (`pnpm boundaries`, also run in CI and by `pnpm check`):

| From          | May import                                                                                                     |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `frontend/*`  | `packages/ui`, `packages/sdk`, `packages/types`, `packages/blocks` (types/registry only)                       |
| `backend/cms` | `packages/blocks`, `packages/types`, `packages/sdk` (revalidate client, studio types), `packages/ops` (outbox) |
| `packages/*`  | other `packages/*` only, never an app                                                                          |

`frontend/` never imports anything from `backend/`, and the reverse is also forbidden.

---

## 4. What each app does

### 4.1 `backend/cms`: Payload

- Collections, globals, access control, hooks (§5).
- The admin UI, and inside it the **studio** at `/admin/studio` (§7): sites, dashboard, content list, page editor with live preview, assets, block library, settings. Opening a page anywhere in the admin opens it in the studio; "Edit as form" switches to Payload's own form.
- **AI** for the studio (§9): New page with AI, ✨ on text fields, the AI tab and AI chat for one section, with topic guides and reference documents per site.
- Content REST API at `/api/*`. The frontend calls it through the sdk. Studio endpoints live under `/api/studio/*` (`src/endpoints`).
- Media uploads to S3 through `@payloadcms/storage-s3` when `S3_BUCKET` is set; to `backend/cms/media` in local dev. AI reference documents are stored the same way.
- Authentication for editors (Payload auth).
- An activity log (`activity`): who created, changed, published or deleted what, written by hooks in the same transaction.
- Database migrations for schema `payload`, and for schema `ops` (the outbox, `packages/ops`), which the server also applies at startup.
- **Background loop** (`src/background`, started from `src/instrumentation.ts` when the server starts; never during `next build`). _Added 2026-12-10; this was the `backend/api` worker._
  - Outbox delivery (§8.1): a plain polling loop, because the outbox table already is the durable queue.
  - Scheduled publish (§8.2): every minute, runs Payload's due jobs.
  - Hourly prune of delivered outbox rows older than 14 days.
  - Every instance runs it. Rows are claimed with `FOR UPDATE SKIP LOCKED`, and due jobs run only in the instance holding a Postgres advisory lock, so nothing is done twice. `BACKGROUND_JOBS=off` turns it off for an instance.
  - So the CMS must run as an always-on server, not serverless.

It does **not** render public pages.

### 4.2 `backend/api` (removed)

_Removed 2026-12-10._ It was a NestJS app whose only working part was the worker: outbox delivery, scheduled publish and outbox pruning, which now run in the CMS's background loop (§4.1). AI runs in the CMS server (studio-ai.md). Schema `ops` is applied by the CMS (`pnpm --filter @adstia/cms migrate:ops`, and at startup). Nothing writes to schema `payload` except Payload itself.

### 4.3 `frontend/web`: Next.js

- One deploy serves all sites. `proxy.ts` maps the request host to a site (404 for unknown hosts) and applies the site's redirects before any page renders.
- `app/[[...slug]]/page.tsx` resolves path → page or author through the sdk (`cms.content.pageByPath`) and renders it (`components/templates`). A page with sections in `body` is built from them (`PageBody`); a page not yet moved to `body` uses the old template its type stands for, until dynamic-pages.md Phase 4b removes them. `PAGE_BODY=off` renders the old templates (for the parity check, and as a way back).
- All content reads go through `src/cms` (server-only), which wraps `@adstia/sdk`. Nothing else in `web` reads content.
- Published reads are cached with tags (`sites`, `site:{id}`, `nav:{siteId}`, `redirects:{siteId}`, defined in `@adstia/sdk` `CACHE_TAGS`). `CMS_CACHE_SECONDS` (default 1 hour) is only a safety net for when revalidation is down. `proxy.ts` keeps hosts and redirects in memory for `PROXY_CACHE_SECONDS`, and revalidation clears that too. See performance.md for the CDN caching.
- Studio preview: a page opened with `?studio-preview=<token>` shows the latest draft (§7.3). No cookie, no draft mode.
- `POST /api/revalidate`, which accepts only HMAC-signed calls from the CMS's outbox delivery (`REVALIDATE_SECRET`, `x-adstia-signature: t=…,v1=…`, at most 5 minutes old).
- Per site: header and footer from `site-settings` navigation, Organization JSON-LD from `site-settings.organization`, page JSON-LD, metadata with the site's name and origin, `sitemap.xml`, `robots.txt`, site verification files.
- Tracking per site from `site-settings.tracking` (GTM, Clarity, Jitsu host, Ahrefs key). GTM, Clarity and Ahrefs are off on local hosts (`localhost`, `*.localhost`). An empty Jitsu host means Adstia's server (`tracking.adstiacms.com`).
- `/api/proxy-image` serves remote images from the site's origin. It only fetches from the CMS and `IMAGE_PROXY_HOSTS`, so it is not an open proxy.
- `/files/<media id>/<name>.pdf` serves the File block's PDFs from the site's origin (rewritten to `app/api/files`). It serves only PDFs of the requesting site's media library, fetched from the CMS and streamed with byte ranges passed through. `?download=1` saves the file instead of opening it. Page addresses never end in `.pdf`, so the rewrite cannot hide a page.
- The File block shows a PDF as a card: the file's name, description and size, with Preview and Download. The PDF itself is never shown in the page. Preview opens `/files/<media id>/view` in a new tab: the site's page (inside its header and footer, not indexed) showing the file in the site's own viewer (`PdfViewer`), since phones (Android) download a PDF instead of showing it. The viewer draws the pages with PDF.js (legacy build, for older browsers too), with page and zoom controls, full screen and selectable text, and draws each page only when it is about to be seen. Its worker and data files are copied from `pdfjs-dist` to `public/pdfjs/<version>/` by `scripts/copy-pdfjs.ts` before `dev` and `build` (generated, not committed; `netlify.toml` caches them for a year). In the studio, links to `/files/` open in a new tab instead of the editor.
- The carrier data API (carrier cards) is external and set with `NEXT_PUBLIC_CARRIERS_API_URL`.
- Block and template components live in `frontend/web/src/components`. The studio's preview is the web app itself in an iframe, so the CMS does not need them.
- Lead forms and the quiz routes are not ported yet (see §14).

---

## 5. Data model

All content collections have a required `site` relationship, indexed. Access rules filter every read and write by the sites the user may access.

### 5.1 Collections (schema `payload`)

| Collection       | Purpose                                                                                     | Key fields                                                                                                                                                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sites`          | One row per website (the plugin's tenant collection)                                        | `name`, `slug`, `domains[]`, `status`                                                                                                                                                                                                                                                                                |
| `site-settings`  | One document per site: navigation, organization schema, tracking IDs                        | `site`, `mainMenu`, `mainFooter`, `organization`, `tracking`                                                                                                                                                                                                                                                         |
| `folders`        | Content tree; a folder decides the URL prefix                                               | `site`, `name`, `slug`, `parent`, computed `path`                                                                                                                                                                                                                                                                    |
| `page-types`     | The kinds of page a site has, as data (dynamic-pages.md §7). Super-admin only               | `site`, `name`, `key`, features (`article`, `carrierReview`, `homepage`…), starter page, allowed sections, defaults                                                                                                                                                                                                  |
| `pages`          | All pages in one collection                                                                 | `site`, `folder`, `slug`, computed `path`, `pageType`, `body` (section blocks), `isTemplate` ("Use as a template"), `aiGuide`, `seo`, authors, `publishedAt`, `legacyId`; drafts, versions and scheduled publish on. The hidden `template` select is kept in step with the page type until dynamic-pages.md Phase 4b |
| `saved-sections` | A block or a list row kept by name, to insert again (studio-admin.md §19)                   | `site`, `name`, `kind`, `blockType`, `data`, `savedBy`. Inserting places a copy; nothing is linked                                                                                                                                                                                                                   |
| `authors`        | Bylines with a public profile at `/authors/<slug>`                                          | `site`, `name`, `slug`, computed `path`, bios, `profileImage`, `credentials`; drafts + versions on                                                                                                                                                                                                                   |
| `media`          | Images and files (S3)                                                                       | `site`, `alt`, `caption`, sizes, focal point                                                                                                                                                                                                                                                                         |
| `redirects`      | URL redirects per site                                                                      | `site`, `from`, `to`, `type` (301/302); created automatically when a page `path` changes                                                                                                                                                                                                                             |
| `ai-guides`      | AI topic guides: what the AI should know for one kind of page (studio-ai-knowledge.md §3.2) | `site`, `name`, `instructions`, `folders`, `template`, `documents`, `examples`                                                                                                                                                                                                                                       |
| `ai-documents`   | PDFs and text files the AI may take facts from. Never public                                | `site`, `title`, `status`, `pages`, `characters`, `chunks` (the text the AI is sent)                                                                                                                                                                                                                                 |
| `activity`       | Who changed what. Written only by hooks; read-only through the API                          | `site`, `user`, `userName`, `action`, `docCollection`, `docId`, `docName`, `docPath`                                                                                                                                                                                                                                 |
| `users`          | Editors                                                                                     | `email`, `role` (`super-admin` or `member`), `sites[]` = `{ site, role }` with role `site-admin`, `editor` or `reviewer`                                                                                                                                                                                             |

Planned in the first design and **not built**: `templates` (a page marked "Use as a template" does this job, studio-admin.md §17), linked shared `sections` (saved sections are copies instead), `forms` (§14) and `api-keys` (nothing needs a machine user).

**One page collection:** the old `Pages`, `InsurancePages`, `CarrierPages` and `LegalPages` became one `pages` collection. Since dynamic-pages.md, what kind of page it is comes from `pageType`, and its content from `body`.

### 5.2 Globals → per-site documents

Payload globals are single documents, so they can't be per site. `SiteNavigation` and `SiteSchema` became the `site-settings` collection, which the multi-tenant plugin runs in `isGlobal` mode: one document per site, opened from the admin like a global for the selected site.

### 5.3 Tables in schema `ops` (Drizzle, `packages/ops`)

| Table    | Purpose                                                                                                                                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `outbox` | `id`, `type` (`page.published`, `page.unpublished`, `page.deleted`, `page.moved`, `nav.changed`, `media.changed`, `redirects.changed`, `site.changed`), `siteId`, `payload` JSON, `createdAt`, `attempts`, `nextAttemptAt`, `processedAt`, `failedAt`, `lastError` |

The `ai_jobs`, `workflow_events` and `audit_log` tables of the first design were not built. AI runs in the request and stores no job (§9), and the `activity` collection (§5.1) records who changed what.

### 5.4 URL resolution

`page.path = folder path + "/" + slug` ("/" for the homepage; `/authors/<slug>` for authors), computed in a `beforeValidate` hook and unique per site across pages and authors (hook check + `unique(site, path)` index). In the same transaction:

- A published page whose path changes gets a redirect from the old path. Older redirects to the old path are re-pointed (no chains), and a redirect away from the new path is removed.
- Renaming or moving a folder re-saves its subfolders (which cascade further) and rewrites the paths of its pages with SQL, in the main table and every version. Going through the Local API would add a version per page and could bury unpublished drafts. Only published pages get redirects.
- A folder that still has pages or subfolders can't be deleted.

---

## 6. Block system

Each block is a Payload `Block` config in `backend/cms/src/blocks`, registered once on the Payload config (`config.blocks`) and used by slug from `blocks` fields (`blockReferences`) and from rich text (`BlocksFeature`). Registering once keeps the admin fast and lets blocks nest.

| Where                           | What                                                                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `backend/cms/src/blocks`        | Payload block configs (fields, labels, admin UI, short `dbName`s for Postgres' 63-character identifier limit)                 |
| `packages/blocks`               | Slugs, where each block may be used, rich-text nesting tiers, select option values. No Payload runtime, safe for the frontend |
| `packages/types`                | Generated types for every block and collection (`pnpm --filter @adstia/cms generate:types`)                                   |
| `packages/ui` + `frontend/web`  | Block components typed with the generated types, mapped by slug in the block renderer                                         |
| `backend/cms/src/studio/lib/ai` | JSON schema for structured LLM output and validation of what the LLM returns, derived from the Payload fields                 |

Rich text can embed blocks, but Lexical can't handle cycles, so rich-text editors come in three tiers (FULL ⊃ MID ⊃ LEAF; see `packages/blocks/src/slugs.ts`). A unit test keeps blocks that embed blocks out of the LEAF tier.

- A test checks that every block has a renderer (`packages/ui/src/block-renderer.test.tsx`).
- Section blocks (the parts of the old templates) sit in a page's `body` next to the content blocks (dynamic-pages.md §2–3).
- Every block has a Layout & style section in the studio (studio-admin.md §25–28).

---

## 7. Editing and live preview

The editor is the **studio**, inside Payload's admin. Its design is spread over these documents:

| Document                                                   | Covers                                                                                                      |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [studio.md](studio.md)                                     | The visual editor: screen, schema-driven forms, rich text, preview and click-to-edit, saving and publishing |
| [studio-in-admin.md](studio-in-admin.md)                   | Why and how the studio moved from `frontend/studio` into Payload's admin                                    |
| [studio-admin.md](studio-admin.md)                         | The admin flow (sites, dashboard, content, activity) and every editor feature built since, one section each |
| [studio-editor-in-content.md](studio-editor-in-content.md) | Opening the editor inside the Content screen                                                                |
| [dynamic-pages.md](dynamic-pages.md)                       | Section blocks and page types as data                                                                       |
| [design-system.md](design-system.md)                       | The admin and studio's look: tokens, light/dark mode, icons                                                 |

### 7.1 What editors get (summary)

- A block tree, a form for the selected block and a live preview of the page on its site; clicking in the preview selects the block.
- New page from a page type or from a page marked "Use as a template"; Duplicate; Rename; copy and paste of blocks; saved sections.
- A full rich-text toolbar (headings, tables with rich cells, anchors, alignment, colours from the brand palette, emoji, format painter and more), and pasting a whole document.
- Autosave, publish, schedule publish, history, and a page check before publishing (studio-admin.md §32).
- Preview links to share a draft.

### 7.2 Content tree

The studio's Content screen shows the site's `folders` and `pages` as a tree. The site is chosen in the studio, and every list is filtered by it.

### 7.3 Preview security

_Revised: the first design used Next.js draft mode and a read-only API key. Browsers block a draft-mode cookie inside the studio's iframe, so the token travels in the URL instead (studio.md §4.1)._

1. The studio asks the CMS for a preview token: `POST /api/studio/preview-token { pageId }`. The CMS reads the page with the editor's own access, then returns an HMAC-SHA256-signed token (`{pageId, siteId, userId, exp}`, `PREVIEW_SECRET`, shared only by the CMS and web).
2. The iframe loads `https://<site>/<path>?studio-preview=<token>`. No cookie is used.
3. Web checks the signature, the expiry and that the token's site is the site being served, then reads the draft from `GET /api/studio/preview-page?token=…` on the CMS (never cached). The CMS checks the token again and reads the page **with that user's current access**, so removing an editor from a site ends their previews at once. Web holds no CMS key.
4. A preview is `noindex`, sends no analytics and skips the published page's JSON-LD. A missing, expired or forged token shows the public page.

---

## 8. Publishing and revalidation

### 8.1 Flow

```mermaid
sequenceDiagram
  participant E as Editor
  participant C as cms (Payload)
  participant DB as Postgres
  participant W as cms background loop
  participant WEB as web
  E->>C: Publish page
  C->>DB: BEGIN; update page (status=published, new version)
  C->>DB: insert ops.outbox(page.published, {siteId, pageId, path, oldPath})
  C->>DB: COMMIT
  W->>DB: BEGIN; claim due rows (FOR UPDATE SKIP LOCKED, up to 100)
  W->>WEB: POST /api/revalidate {tags:[site:1, ...]} (HMAC signed)
  WEB-->>W: 200
  W->>DB: mark rows processed; COMMIT
```

- The outbox row is written in Payload's hooks **in the same transaction** as the change. If the publish rolls back, no event is sent.
- Draft saves emit nothing. Payload's `afterChange` cannot tell a draft save from an unpublish, so the hooks compare the live row (`_status`, `path`, `updatedAt`) before and after the change.
- Tags are site-wide: any page event revalidates `site:{id}`, which refreshes every cached read for that site, including listings, related cards and the sitemap. Per-page tags would miss pages that embed others. `nav.changed` adds `nav:{id}`, `redirects.changed` adds `redirects:{id}`, and `site.changed` adds `sites` as well.
- The background loop merges the tags of a whole batch into one call. It polls every `OUTBOX_POLL_MS` (1s) when idle, and runs batches back to back while there is work.
- Failed deliveries retry with exponential backoff (2^attempts seconds, at most 10 minutes). After 10 attempts the row is marked failed and the CMS logs an error every minute. `pnpm --filter @adstia/cms outbox:retry` requeues failed rows. Showing them in the admin is left for later.
- Rows survive a crash: a restarted CMS delivers everything pending. Several CMS instances can run at once; each row is delivered once.

### 8.2 Scheduled publish

Payload's built-in scheduling (`versions.drafts.schedulePublish`) queues a Payload job; the studio offers it next to Publish. Every minute the CMS's background loop runs the due jobs (`payload.jobs.run`), in one instance at a time (a Postgres advisory lock; Payload's own job claim is not safe across instances). So a scheduled page goes live within about a minute of its time. The `/api/payload-jobs/run` endpoint is super-admin only. Publishing goes through the same hooks, so the same outbox flow applies.

### 8.3 Review workflow

Not built. The first design planned `workflowState` (`draft → in_review → approved → published`), with approval required per site. What holds today: the `reviewer` role can read but not publish, and AI never publishes: AI-created pages start as drafts and a human publishes them.

---

## 9. AI

_Revised 2026-12-10: the first design ran AI as queued jobs in `backend/api`. There is no `backend/api` and no queue: AI runs in the CMS server, in the editor's request, with the editor's access._

| Document                                             | Covers                                                                                               |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [studio-ai.md](studio-ai.md)                         | New page with AI (builds real page sections), ✨ on text fields, the AI tab, AI chat for one section |
| [studio-ai-knowledge.md](studio-ai-knowledge.md)     | Topic guides (`ai-guides`), reference documents (`ai-documents`), example pages                      |
| [studio-ai-attachments.md](studio-ai-attachments.md) | Files attached to an AI tab chat, kept encrypted in Redis                                            |

- The LLM only fills block data. It can't invent block types: the output schema lists only the blocks the page allows, derived from the Payload fields, and what comes back is validated before anything is saved.
- AI output is a draft or an edit in the editor; a human always reviews and publishes it.
- The provider is OpenRouter (`OPENROUTER_API_KEY`), the models are set with `AI_MODELS`, and `STUDIO_AI` turns AI on or off.

---

## 10. Auth and access

| Actor         | How they authenticate                                       | What they can do                                               |
| ------------- | ----------------------------------------------------------- | -------------------------------------------------------------- |
| Editor        | Payload login (HTTP-only cookie)                            | Read and write content on their `sites[]`, by role             |
| `web` → `cms` | None for published reads; a preview token for drafts (§7.3) | Published content; one page's draft with a valid preview token |
| CMS → `web`   | HMAC signature + timestamp (5-minute window)                | Revalidate only                                                |

Roles: `super-admin` (all sites, sites, users, page types). Per site: `site-admin` (content, site settings, redirects, AI knowledge, deletes), `editor` (create, edit, publish; no deletes), `reviewer` (read). Payload's own content screens are super-admin only; members work in the studio. Only super-admins manage users. The first account created becomes a super-admin. The multi-tenant plugin limits members to their own sites; on top of that, update and delete rules always filter on the stored document's site, never on incoming data. Access functions live in `backend/cms/src/access/`, with unit tests, and integration tests cover them against Postgres.

---

## 11. Migration from the live affordableplans.net

The live site read its content from **Storyblok** (drafts included); the legacy Payload database was never filled. So Storyblok is the source.

1. Create site `affordableplans` with domain `affordableplans.net` (`pnpm --filter @adstia/cms seed`).
2. `backend/cms/src/legacy/` (`pnpm --filter @adstia/cms migrate:legacy <command>`):
   - `extract` downloads every story (draft and published) and the asset list into `.migration/snapshot.json`. Needs `STORYBLOK_CONTENT_TOKEN` (read-only content token).
   - `dry-run` transforms the snapshot, writes nothing, and writes `.migration/report.md` (errors, warnings, never-published stories).
   - `load` writes the snapshot into the site through Payload's Local API, in passes: media → folders (one per parent path) → a stub per story → full content (the published version, or the draft if never published) → site settings (`siteNavigation`, `site-schema`) → the live site's redirects (`redirects.json`, taken from its `next.config.ts`, plus `/home → /`). It refuses a non-local database without `--allow-remote-database`.
   - Mapping: `insurancePage`, `carrierPage`, `legalPage`, `homePage`, `aboutPage`, `knowledgePage`, `archivePage` → `pages` with the matching type; `author` → `authors`; rich text → Lexical (rendered to the same HTML); Storyblok `_uid`s are kept as block ids (a `_uid` copied into several stories gets `-<story id>`).
   - Re-runnable: every document keeps `legacyId` (`storyblok:<uuid>`, `storyblok-asset:<id>`, `storyblok-folder:<path>`) and is updated, never duplicated. Redirects someone changed in the CMS are kept.
   - Storyblok's created/published/updated times are kept. The load runs with the outbox off and ends with one `site.changed` event.
   - Storyblok has no users to migrate: editors are invited in the new admin.
3. **Parity check** (`pnpm --filter @adstia/web parity --old=<live> --new=<staging> --paths-file=../../backend/cms/src/legacy/redirects.json`): crawls the union of both sitemaps plus the old redirects, and compares per URL: status and redirect target (301 = 308), `<title>`, every named meta tag, canonical, JSON-LD, and the normalized `<main>` HTML (after resolving React's streamed Suspense segments, as a browser does). It also compares sitemap membership, robots.txt rules and `--extra` files. Report: `.parity/report.md`; exit code 1 on any unexplained difference.
   - Known differences are listed in `scripts/parity.ts`: `ACCEPTED` (a field on matching pages) and `REWRITES` (a known string in the old page, replaced before comparing, so everything else is still compared). Each has a reason that the report prints.
   - The web app must run with `TZ=UTC`: dates are formatted on the server, as on the old host.
   - Pages moved to `body` (dynamic-pages.md Phase 3) were checked the same way; `PAGE_BODY=off` renders the old templates.
4. Cutover: freeze edits in Storyblok → `extract` → `load` → parity check on staging → switch DNS → keep the old app for 2 weeks for rollback. The old app's code is no longer on `main` (§1.1); it can be restored from history if a rollback needs it.

---

## 12. Deployment and environments

| Unit           | Runs as                                                       | Scales on                  |
| -------------- | ------------------------------------------------------------- | -------------------------- |
| `frontend/web` | Next.js behind a CDN                                          | Traffic, mostly CDN-cached |
| `backend/cms`  | Always-on Node server, 1+ instances; runs the background loop | Editor count (small)       |
| Postgres       | Managed                                                       | —                          |
| Redis          | Optional; managed                                             | —                          |
| Media          | S3-compatible storage                                         | —                          |

- `netlify.toml` holds the Netlify settings shared by the CMS and web builds; each one's build command and folders are set in Netlify's UI. The production environment runs the CMS and web only.
- Environments: `local` (docker-compose: Postgres :5434, Redis :6380), and the deployed ones. Each has its own database, Redis, bucket and secrets.
- CI (GitHub Actions, `.github/workflows/ci.yml`): install, `format:check`, `boundaries`, then Turborepo lint, typecheck, test and build.
- Each app's env is validated at startup (`backend/cms/src/env.ts`, `frontend/web/src/env.ts`). An app refuses to start with missing config.

---

## 13. Observability and testing

- **Logs:** the CMS logs outbox failures every minute until they are retried. Structured logs, Sentry and metrics (outbox lag, revalidate latency, AI cost per site) are not set up yet.
- **Health checks:** `cms:/health`, `web:/api/health`.
- **Tests:**
  - Unit (Vitest): access rules, path computation, block definitions, outbox events, rendering.
  - Integration (`pnpm --filter @adstia/cms test:integration`): Payload + Postgres on database `adstia_platform_test`, reset each run; covers content, page types, the studio, activity, the File block, the outbox and more.
  - Migration parity check (§11).

---

## 14. Build plan

Each phase is one or more PRs and ends in something that works.

| Phase                         | Delivers                                                                                                                                 | Status                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **0. Foundations**            | Monorepo scaffold, docker-compose, `packages/config`, CI, empty apps that boot                                                           | Built                                                                       |
| **1. Content core**           | `sites`, `users` with site access, `folders`, `pages`, `media`, `authors`, `redirects`; block system with the existing blocks ported     | Built                                                                       |
| **2. Public rendering**       | `web` with host → site, path → page, all ported block components, SEO, sitemap, tracking                                                 | Built                                                                       |
| **3. Publish pipeline**       | Outbox, background delivery, revalidation, scheduled publish                                                                             | Built (in the CMS since 2026-12-10)                                         |
| **4. Migration + parity**     | Legacy migration script, parity crawler                                                                                                  | Built                                                                       |
| **5. Studio (visual editor)** | The studio inside Payload's admin: live preview with click-to-edit, admin flow, templates, saved sections, rich text, page types as data | Built; dynamic-pages.md Phase 4b (removing the old template fields) is left |
| **6. AI**                     | New page with AI, ✨ on text fields, AI tab, AI chat for one section, topic guides and documents, attachments                            | Built (in the CMS, §9)                                                      |
| **7. Cutover**                | Production deploy, DNS switch, old app read-only                                                                                         | Repo moved (§1.1); DNS switch not recorded here                             |
| **8. Second site**            | Onboard the next Adstia site                                                                                                             | Not started                                                                 |

Not built yet: forms and quizzes (a `forms` collection replacing the 8 hard-coded quiz routes), the review workflow (§8.3), and observability (§13).

---

## 15. Open questions

1. **Hosting.** Where does the always-on CMS run in production, next to web on Netlify?
2. **Which site is second,** and does it need features the current blocks don't cover (for example medicare call tracking with Ringba)?
3. **Locales.** Is any site multilingual? Payload localization is cheap to turn on now and costly to add later.
4. **AI budget:** is there a per-site monthly cost limit?
5. **Review workflow.** Which sites require approval before publishing?
6. ~~**Repo hosting.** Should the GitHub repo live in the `adstia-new` org?~~ Answered 2026-12-18: it lives in `adstia-new/affordableplans-payload` (§1.1).

---

## 16. Documents in this folder

| Document                                                   | About                                         |
| ---------------------------------------------------------- | --------------------------------------------- |
| design.md                                                  | This overview                                 |
| [dynamic-pages.md](dynamic-pages.md)                       | Section blocks and page types as data         |
| [studio.md](studio.md)                                     | The visual editor                             |
| [studio-in-admin.md](studio-in-admin.md)                   | Moving the studio into Payload's admin        |
| [studio-admin.md](studio-admin.md)                         | Admin flow and editor features, by date built |
| [studio-editor-in-content.md](studio-editor-in-content.md) | The editor inside the Content screen          |
| [studio-ai.md](studio-ai.md)                               | AI in the studio                              |
| [studio-ai-knowledge.md](studio-ai-knowledge.md)           | AI topic guides and reference documents       |
| [studio-ai-attachments.md](studio-ai-attachments.md)       | AI tab attachments                            |
| [performance.md](performance.md)                           | Render speed and caching                      |
| [design-system.md](design-system.md)                       | The admin and studio's design system          |
