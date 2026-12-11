# Adstia Content Platform: Architecture Design

Status: **Draft, awaiting approval**
Date: 2026-12-06
Replaces: the single-app setup in `affordableplans-payload` (that repo stays untouched while this one is built)

---

## 1. Why we are building this

`affordableplans-payload` is one Next.js app that holds Payload CMS and the affordableplans.net site together. That worked for one site. It no longer fits because:

1. **More sites are coming.** Other Adstia sites (for example medicare) will use the same CMS, so content, users and settings must be separated per site.
2. **Heavy background work.** AI page generation and bulk jobs need their own process and scaling. They should not run inside the website's process.
3. **More custom code.** We want our own editor experience: a Storyblok-style page builder, templates and AI tools. Payload alone doesn't give us that.
4. **Separate teams and deploys.** Backend and frontend need to ship on their own schedules without breaking each other.

### Goals

- One GitHub repo. The backend and frontend live in separate folders and deploy separately.
- Multi-site from day one.
- Editors can build a page from sections and templates in minutes, with live preview.
- AI can draft pages; a human always reviews and publishes them.
- A publish shows on the live site within seconds, and a failed cache refresh is retried, never lost.
- Every existing affordableplans.net page and URL renders identically after migration.

### Not in scope

- A drag-and-drop canvas editor. The editor is a block tree, property forms and live preview.
- An in-browser schema editor. Block schemas stay in code.
- Replacing Payload. Payload remains the content store and admin.

---

## 2. Key decisions

| #   | Decision                                                                                                                                                                                                                                                                                                                       | Why                                                                                                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **Payload stays the CMS.** It owns content, admin UI, auth, drafts, versions and media.                                                                                                                                                                                                                                        | Rebuilding these would take months and add nothing new.                                                                                                                                                                                               |
| D2  | **No separate backend service.** _Revised 2026-12-10: was "NestJS sits beside Payload" (`backend/api`); it only ran the outbox worker and scheduled publish, which now run inside the CMS (§4.1), and AI runs in the CMS server (studio-ai.md)._                                                                               | One fewer service to deploy and keep in sync. Postgres locks make it safe to run several CMS instances.                                                                                                                                               |
| D3  | **One repo, with `backend/`, `frontend/` and `packages/` folders** (pnpm workspaces + Turborepo).                                                                                                                                                                                                                              | Block schemas and types must be shared. One repo keeps them in sync with no package publishing. Each app still deploys on its own.                                                                                                                    |
| D4  | **Multi-site through a `site` field on every document,** using Payload's official multi-tenant plugin (`sites` is the tenant collection), not a separate database per site.                                                                                                                                                    | One editor login works across sites, the admin gets a site switcher, and access rules isolate the data.                                                                                                                                               |
| D5  | **Payload block configs are the source of truth** (`backend/cms/src/blocks`). `packages/blocks` holds the Payload-free shared parts: slugs, nesting tiers and select values. Types come from `payload generate:types` into `packages/types`.                                                                                   | Blocks use Payload-only features (block references, rich text with embedded blocks, conditional fields, short table names) that a Zod schema can't express. _Revised in phase 1; the AI output schema is derived from the Payload fields in phase 6._ |
| D6  | **The page editor is a separate app, `frontend/studio`** (Storyblok-like visual editor), on top of Payload's API. _Revised 2026-12-06; was a custom view inside Payload's admin._ _Revised again 2026-12-06: the studio moves into Payload's admin as full-screen custom views; see [studio-in-admin.md](studio-in-admin.md)._ | Editors get a Storyblok-like workflow (click a block in the live preview to edit it) that Payload's admin layout can't give. Payload still owns content, auth, drafts, versions and access. See [studio.md](studio.md).                               |
| D7  | **Publishing uses an outbox.** A Payload hook writes an event in the same database transaction, and the CMS's background loop delivers it.                                                                                                                                                                                     | Revalidation gets retries. A publish never ends up half-done.                                                                                                                                                                                         |
| D8  | **REST + OpenAPI, no GraphQL.**                                                                                                                                                                                                                                                                                                | One API style. Typed clients are generated for the frontend.                                                                                                                                                                                          |
| D9  | **Redis is optional** (AI tab attachments only). _Revised 2026-12-10: was required for BullMQ queues; there are no queues now._                                                                                                                                                                                                | The outbox table is the durable queue; scheduled publish uses Payload's jobs table.                                                                                                                                                                   |
| D10 | **The frontend reads data only through `packages/sdk`.**                                                                                                                                                                                                                                                                       | The frontend never imports Payload or touches the database, so the backend can change without frontend rewrites.                                                                                                                                      |

---

## 3. System overview

```mermaid
flowchart TB
  editor([Editor / Admin])
  visitor([Website visitor])

  subgraph FE["frontend/"]
    web["web: Next.js<br/>public sites, block renderer,<br/>draft mode for preview"]
  end

  subgraph BE["backend/"]
    cms["cms: Payload on Next.js<br/>admin UI + page builder view<br/>content REST API, auth, drafts"]
    bg["cms background loop<br/>(in the same server):<br/>outbox delivery, scheduled publish"]
  end

  subgraph DATA["Data"]
    pg[("PostgreSQL<br/>schema payload + schema ops")]
    redis[("Redis<br/>AI attachments (optional)")]
    s3[("S3 media")]
  end

  cdn["CDN / hosting"]
  llm["LLM provider"]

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
adstia-content-platform/
├─ backend/
│  └─ cms/            Payload 3 hosted in Next.js: admin, studio, content REST API,
│                     background loop (src/background: outbox delivery, scheduled publish)
├─ frontend/
│  └─ web/            Next.js 16: all public sites, chosen by domain
├─ packages/
│  ├─ blocks/         block slugs, rich-text nesting tiers, select option values
│  ├─ ui/             React block components (used by web AND live preview)
│  ├─ sdk/            typed client for the cms REST endpoints, signed revalidate client
│  ├─ types/          generated Payload types + shared DTOs
│  ├─ ops/            schema "ops" (Drizzle): outbox table, event types → cache tags
│  └─ config/         tsconfig, eslint, prettier, env validation helpers
├─ docs/architecture/
├─ docker-compose.yml Postgres + Redis for local dev (media goes to local disk)
├─ pnpm-workspace.yaml
└─ turbo.json
```

Allowed import directions. A lint rule (`eslint-plugin-boundaries`) enforces them:

| From          | May import                                                                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `frontend/*`  | `packages/ui`, `packages/sdk`, `packages/types`, `packages/blocks` (types/registry only)                                                                     |
| `backend/cms` | `packages/blocks`, `packages/ui` (for the preview and builder thumbnails), `packages/types`, `packages/sdk` (revalidate client), `packages/ops` (the outbox) |
| `packages/*`  | other `packages/*` only, never an app                                                                                                                        |

`frontend/` never imports anything from `backend/`, and the reverse is also forbidden.

---

## 4. What each app does

### 4.1 `backend/cms`: Payload

- Collections, globals, access control, hooks (§5).
- The admin UI with custom views: the **Page Builder** (§7) and **AI Generate** (a form that calls `api`).
- Content REST API at `/api/*`. The frontend calls it through the sdk.
- Media uploads to S3 through `@payloadcms/storage-s3` when `S3_BUCKET` is set; to `backend/cms/media` in local dev.
- Authentication for editors (Payload auth).
- Database migrations for schema `payload`, and for schema `ops` (the outbox, `packages/ops`), which the server also applies at startup.
- **Background loop** (`src/background`, started from `src/instrumentation.ts` when the server starts; never during `next build`). _Added 2026-12-10; this was the `backend/api` worker._
  - Outbox delivery (§8.1): a plain polling loop, because the outbox table already is the durable queue.
  - Scheduled publish (§8.2): every minute, runs Payload's due jobs.
  - Hourly prune of delivered outbox rows older than 14 days.
  - Every instance runs it. Rows are claimed with `FOR UPDATE SKIP LOCKED`, and due jobs run only in the instance holding a Postgres advisory lock, so nothing is done twice. `BACKGROUND_JOBS=off` turns it off for an instance.
  - So the CMS must run as an always-on server (a container), not serverless.

It does **not** render public pages.

### 4.2 `backend/api` (removed)

_Removed 2026-12-10._ It was a NestJS app whose only working part was the worker: outbox delivery, scheduled publish and outbox pruning, which now run in the CMS's background loop (§4.1). The planned AI, workflow and integration endpoints were never built there; AI runs in the CMS server (studio-ai.md). Schema `ops` is now applied by the CMS (`pnpm --filter @adstia/cms migrate:ops`, and at startup). Nothing writes to schema `payload` except Payload itself.

### 4.3 `frontend/web`: Next.js

- One deploy serves all sites. `proxy.ts` maps the request host to a site (404 for unknown hosts) and applies the site's redirects before any page renders.
- `app/[[...slug]]/page.tsx` resolves path → page or author through the sdk (`cms.content.pageByPath`), then picks the template from `page.template` and renders blocks through the block registry.
- All content reads go through `src/cms` (server-only), which wraps `@adstia/sdk`. Nothing else in `web` reads content.
- Published reads are cached with tags (`sites`, `site:{id}`, `nav:{siteId}`, `redirects:{siteId}`, defined in `@adstia/sdk` `CACHE_TAGS`). `CMS_CACHE_SECONDS` (default 1 hour) is only a safety net for when revalidation is down. `proxy.ts` keeps hosts and redirects in memory for `PROXY_CACHE_SECONDS`, and revalidation clears that too.
- Draft mode (`/api/preview`) for live preview, guarded by a signed token (§7.3). Phase 5.
- `POST /api/revalidate`, which accepts only HMAC-signed calls from the CMS's outbox delivery (`REVALIDATE_SECRET`, `x-adstia-signature: t=…,v1=…`, at most 5 minutes old).
- Per site: header and footer from `site-settings` navigation, Organization JSON-LD from `site-settings.organization`, page JSON-LD by template, metadata with the site's name and origin, `sitemap.xml`, `robots.txt`.
- Tracking per site from `site-settings.tracking` (GTM, Clarity, Jitsu host, Ahrefs key). GTM, Clarity and Ahrefs are off on local hosts (`localhost`, `*.localhost`).
- `/api/proxy-image` serves remote images from the site's origin. It only fetches from the CMS and `IMAGE_PROXY_HOSTS`, so it is not an open proxy.
- `/files/<media id>/<name>.pdf` serves the File block's PDFs from the site's origin (rewritten to `app/api/files`). It serves only PDFs of the requesting site's media library, fetched from the CMS and streamed with byte ranges passed through. `?download=1` saves the file instead of opening it. Page addresses never end in `.pdf`, so the rewrite cannot hide a page.
- The File block (rich text only, so no tables or migration) shows a PDF as a card with Preview and Download (the default: the file stays hidden), or in a viewer inside the page. Preview opens `/files/<media id>/view` in a new tab: the site's page (inside its header and footer, not indexed) showing the file in the same viewer, since phones (Android) download a PDF instead of showing it. In the studio, links to `/files/` open in a new tab instead of the editor. The viewer (`PdfViewer`) draws the pages itself with PDF.js (legacy build, for older browsers too), so it looks and works the same in every browser, on phones and in the studio's sandboxed preview, where browsers' own PDF viewers do not show. It has page and zoom controls, full screen and Open, and selectable text. PDF.js loads only when the block nears the screen, and each page is drawn only when it is about to be seen. Its worker and data files are copied from `pdfjs-dist` to `public/pdfjs/<version>/` by `scripts/copy-pdfjs.ts` before `dev` and `build` (generated, not committed).
- The carrier data API (carrier cards) is external and set with `NEXT_PUBLIC_CARRIERS_API_URL`.
- The ported block and template components live in `frontend/web/src/components` for now. They move to `packages/ui` when the CMS needs them too (live preview and builder thumbnails, phase 5).
- Lead forms and the quiz routes are not ported yet (see §14).

---

## 5. Data model

All content collections have a required `site` relationship, indexed. Access rules filter every read and write by the sites the user may access.

### 5.1 Collections (schema `payload`)

| Collection      | Purpose                                                                               | Key fields                                                                                                                                                                                                                                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sites`         | One row per website (the plugin's tenant collection)                                  | `name`, `slug`, `domains[]`, `status`                                                                                                                                                                                                                                                                                      |
| `site-settings` | One document per site: navigation, organization schema, tracking IDs                  | `site`, `mainMenu`, `mainFooter`, `organization`, `tracking`                                                                                                                                                                                                                                                               |
| `folders`       | Content tree; a folder decides the URL prefix                                         | `site`, `name`, `slug`, `parent`, computed `path`                                                                                                                                                                                                                                                                          |
| `pages`         | All page types in one collection                                                      | `site`, `folder`, `slug`, computed `path`, `template` (`home`, `about`, `blog`, `archive`, `insurance`, `carrier`, `legal`), template fields, `seo`, authors, `publishedAt`, `source` (`manual`/`ai`/`template`/`migration`), `legacyId`; drafts + versions on. `scheduledAt` and `workflowState` arrive in phases 3 and 5 |
| `templates`     | Starting points for new pages                                                         | `site` (or global), `name`, `template`, `layout` (blocks), `thumbnail`                                                                                                                                                                                                                                                     |
| `sections`      | Reusable, shared sections (for example a shared CTA used on 200 pages)                | `site`, `name`, `blocks`; referenced from pages via a `sectionRef` block                                                                                                                                                                                                                                                   |
| `authors`       | Bylines with a public profile at `/authors/<slug>`                                    | `site`, `name`, `slug`, computed `path`, bios, `profileImage`, `credentials`; drafts + versions on                                                                                                                                                                                                                         |
| `media`         | Images/files in S3                                                                    | `site`, `alt`, `caption`, sizes, focal point                                                                                                                                                                                                                                                                               |
| `redirects`     | URL redirects per site                                                                | `site`, `from`, `to`, `type` (301/302); created automatically when a page `path` changes                                                                                                                                                                                                                                   |
| `forms`         | Config-driven forms and quizzes (replaces the 8 hard-coded quiz routes)               | `site`, `steps[]`, `fields[]`, `submitTarget`, `successPage`                                                                                                                                                                                                                                                               |
| `users`         | Editors                                                                               | `email`, `role` (`super-admin` or `member`), `sites[]` = `{ site, role }` with role `site-admin`, `editor` or `reviewer`                                                                                                                                                                                                   |
| `api-keys`      | Machine users (planned; not built: nothing needs one since `backend/api` was removed) | `name`, `scopes`, `sites[]` (Payload `useAPIKey`)                                                                                                                                                                                                                                                                          |

**Merging the four page collections:** `Pages`, `InsurancePages`, `CarrierPages` and `LegalPages` become one `pages` collection with a `template` field. Template-specific fields sit in a group that shows only when its template is selected. One collection makes folders, search, the URL tree, templates and AI simpler. The migration maps each old collection to a `template` value (§11).

### 5.2 Globals → per-site documents

Payload globals are single documents, so they can't be per site. `SiteNavigation` and `SiteSchema` become the `site-settings` collection, which the multi-tenant plugin runs in `isGlobal` mode: one document per site, opened from the admin like a global for the selected site.

### 5.3 Tables in schema `ops` (Drizzle, `packages/ops`)

| Table             | Purpose                                                                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `outbox`          | `id`, `type` (`page.published`, `page.unpublished`, `page.deleted`, `page.moved`, `nav.changed`, `media.changed`, `redirects.changed`, `site.changed`), `siteId`, `payload` JSON, `createdAt`, `attempts`, `nextAttemptAt`, `processedAt`, `failedAt`, `lastError` |
| `ai_jobs`         | `id`, `siteId`, `requestedBy`, `input` JSON, `status`, `resultPageId`, `model`, `tokens`, `cost`, `error`, timestamps                                                                                                                                              |
| `workflow_events` | Audit trail: who submitted, approved, rejected or published, and when                                                                                                                                                                                              |
| `audit_log`       | Sensitive admin actions (role changes, deletes, API-key use)                                                                                                                                                                                                       |

### 5.4 URL resolution

`page.path = folder path + "/" + slug` ("/" for the home template; `/authors/<slug>` for authors), computed in a `beforeValidate` hook and unique per site across pages and authors (hook check + `unique(site, path)` index). In the same transaction:

- A published page whose path changes gets a redirect from the old path. Older redirects to the old path are re-pointed (no chains), and a redirect away from the new path is removed.
- Renaming or moving a folder re-saves its subfolders (which cascade further) and rewrites the paths of its pages with SQL, in the main table and every version. Going through the Local API would add a version per page and could bury unpublished drafts. Only published pages get redirects.
- A folder that still has pages or subfolders can't be deleted.

---

## 6. Block system

_Revised in phase 1 (see D5)._ Each block is a Payload `Block` config in `backend/cms/src/blocks`, registered once on the Payload config (`config.blocks`) and used by slug from `blocks` fields (`blockReferences`) and from rich text (`BlocksFeature`). Registering once keeps the admin fast and lets blocks nest.

| Where                           | What                                                                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `backend/cms/src/blocks`        | Payload block configs (fields, labels, admin UI, short `dbName`s for Postgres' 63-character identifier limit)                 |
| `packages/blocks`               | Slugs, where each block may be used, rich-text nesting tiers, select option values. No Payload runtime, safe for the frontend |
| `packages/types`                | Generated types for every block and collection (`pnpm --filter @adstia/cms generate:types`)                                   |
| `packages/ui` + `frontend/web`  | Block components typed with the generated types, mapped by slug in `<BlockRenderer>` (phase 2)                                |
| `backend/cms/src/studio/lib/ai` | JSON schema for structured LLM output and validation of what the LLM returns, derived from the Payload fields                 |

Rich text can embed blocks, but Lexical can't handle cycles, so rich-text editors come in three tiers (FULL ⊃ MID ⊃ LEAF; see `packages/blocks/src/slugs.ts`). A unit test keeps blocks that embed blocks out of the LEAF tier.

Rules:

- A test checks that every block has a renderer, and fails if one is missing (phase 2).
- `pnpm new:block <name>` generates the config, component and test (phase 5).
- The 26 blocks from `affordableplans-payload` were ported unchanged in phase 1; refactors come after rendering parity is proven.

---

## 7. Editing and live preview

> **Superseded for phase 5 by [studio.md](studio.md)** (2026-12-06): the builder is a separate app, `frontend/studio`, with click-to-edit preview. §7.3 (preview tokens) still applies as written.

### 7.1 Page Builder view (inside Payload admin)

```
┌───────────────┬────────────────────────────┬─────────────────────────────┐
│ Block tree    │ Properties (selected block)│ Live preview (iframe → web) │
│ ▸ Hero        │ Heading  [..............]  │                             │
│ ▸ Rich text   │ Image    [pick]            │   rendered page, updates    │
│ ▸ Carrier grid│ Style    [bg][spacing]     │   as you type               │
│ [+ Add block] │                            │   [Desktop|Tablet|Mobile]   │
└───────────────┴────────────────────────────┴─────────────────────────────┘
```

- A custom Payload admin view at `/admin/collections/pages/:id/builder`. Payload's form state and field components keep validation and the draft save cycle.
- **Add block** opens a picker with thumbnails, grouped by category and filtered by the template's allowed blocks.
- Blocks can be reordered, duplicated, hidden, and converted to or from shared `sections`.
- **New page from template** copies the template's `layout` into a new draft in the chosen folder.

### 7.2 Content tree

A custom list view shows the site's `folders` and `pages` as a tree. The site switcher in the admin header sets the current site, which filters every list.

### 7.3 Preview security

1. The admin creates a short-lived (10 min) preview token: an HMAC signature of `{pageId, siteId, userId, exp}` using `PREVIEW_SECRET`.
2. The iframe loads `web/api/preview?token=…`. `web` verifies the token, turns on Next.js draft mode and redirects to the page path.
3. In draft mode, `web` fetches the draft through the sdk using a read-only API key with `draft=true`.
4. Live updates use `@payloadcms/live-preview-react`: the admin posts form state to the iframe, so there is no save round-trip per keystroke.

Shareable preview links (for reviewers outside the admin) use the same token with a longer expiry, which can be revoked by rotating the per-page nonce.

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

Payload's built-in scheduling (`versions.drafts.schedulePublish`) gives editors the "Schedule publish" UI and queues a Payload job. Every minute the CMS's background loop runs the due jobs (`payload.jobs.run`), in one instance at a time (a Postgres advisory lock; Payload's own job claim is not safe across instances). So a scheduled page goes live within about a minute of its time. _Revised 2026-12-10: was the api worker calling `GET /api/payload-jobs/run` with `JOBS_RUN_SECRET`; that endpoint is now super-admin only._ Publishing goes through the same hooks, so the same outbox flow applies.

### 8.3 Review workflow (optional per site)

`workflowState`: `draft → in_review → approved → published`. A site setting decides whether publishing needs approval. AI-created pages **always** start in `draft`, and a human must publish them. Every transition is recorded in `ops.workflow_events`.

---

## 9. AI page generation

_Superseded 2026-12-10: there is no `backend/api`. AI runs in the CMS server, called from the studio; see [studio-ai.md](studio-ai.md) and [studio-ai-knowledge.md](studio-ai-knowledge.md). The original plan is kept below for reference._

```mermaid
sequenceDiagram
  participant E as Editor (admin AI view)
  participant A as api (NestJS)
  participant Q as Redis/BullMQ
  participant W as worker
  participant L as LLM
  participant C as cms (Payload REST)
  E->>A: POST /ai/pages {siteId, folderId, templateId, brief, keywords}
  A->>A: check user can edit site, rate limit
  A->>Q: enqueue ai-generate; insert ops.ai_jobs(queued)
  A-->>E: {jobId}
  W->>L: prompt (template + allowed blocks' JSON schemas + brief)
  L-->>W: structured JSON layout
  W->>W: validate with block Zod schemas; repair or retry once on failure
  W->>C: POST /api/pages (draft, source=ai) as API-key user
  W->>A: update ai_jobs(done, resultPageId, tokens, cost)
  E->>A: GET /ai/jobs/:id (polling) → open the draft in Page Builder
```

- The LLM only fills block data. It can't invent block types, because the output schema lists only the template's allowed blocks.
- Images: the LLM writes `alt` text plus a search query; the editor picks real images. No AI image upload in phase 1.
- Every job records model, tokens and cost for reporting per site.
- The provider sits behind an `LlmProvider` interface. The default model is set in config.

---

## 10. Auth and access

| Actor  | How they authenticate            | What they can do                                   |
| ------ | -------------------------------- | -------------------------------------------------- |
| Editor | Payload login (HTTP-only cookie) | Read and write content on their `sites[]`, by role |

| `web` → `cms` | Read-only API key | Published content; drafts only in draft mode |
| CMS → `web` | HMAC signature + timestamp (5-minute window) | Revalidate only |

Roles: `super-admin` (all sites, sites, users, API keys). Per site: `site-admin` (content, site settings, redirects, deletes), `editor` (create, edit, publish if the workflow allows; no deletes), `reviewer` (read; approve/reject from phase 5). Only super-admins manage users in phase 1. The first account created becomes a super-admin. The multi-tenant plugin limits members to their own sites; on top of that, update and delete rules always filter on the stored document's site, never on incoming data. Access functions live in `backend/cms/src/access/`, with unit tests, and integration tests cover them against Postgres.

---

## 11. Migration from the live affordableplans.net

The live site reads its content from **Storyblok** (drafts included); the legacy Payload database was never filled. So Storyblok is the source.

1. Create site `affordableplans` with domain `affordableplans.net` (`pnpm --filter @adstia/cms seed`).
2. `backend/cms/src/legacy/` (`pnpm --filter @adstia/cms migrate:legacy <command>`):
   - `extract` downloads every story (draft and published) and the asset list into `.migration/snapshot.json`. Needs `STORYBLOK_CONTENT_TOKEN` (read-only content token).
   - `dry-run` transforms the snapshot, writes nothing, and writes `.migration/report.md` (errors, warnings, never-published stories).
   - `load` writes the snapshot into the site through Payload's Local API, in passes: media → folders (one per parent path) → a stub per story → full content (the published version, or the draft if never published) → site settings (`siteNavigation`, `site-schema`) → the live site's redirects (`redirects.json`, taken from its `next.config.ts`, plus `/home → /`). It refuses a non-local database without `--allow-remote-database`.
   - Mapping: `insurancePage`, `carrierPage`, `legalPage`, `homePage`, `aboutPage`, `knowledgePage`, `archivePage` → `pages` with the matching `template`; `author` → `authors`; rich text → Lexical (rendered to the same HTML); Storyblok `_uid`s are kept as block ids (a `_uid` copied into several stories gets `-<story id>`).
   - Re-runnable: every document keeps `legacyId` (`storyblok:<uuid>`, `storyblok-asset:<id>`, `storyblok-folder:<path>`) and is updated, never duplicated. Redirects someone changed in the CMS are kept.
   - Storyblok's created/published/updated times are kept. The load runs with the outbox off and ends with one `site.changed` event.
   - Storyblok has no users to migrate: editors are invited in the new admin.
3. **Parity check** (`pnpm --filter @adstia/web parity --old=<live> --new=<staging> --paths-file=../../backend/cms/src/legacy/redirects.json`): crawls the union of both sitemaps plus the old redirects, and compares per URL: status and redirect target (301 = 308), `<title>`, every named meta tag, canonical, JSON-LD, and the normalized `<main>` HTML (after resolving React's streamed Suspense segments, as a browser does). It also compares sitemap membership, robots.txt rules and `--extra` files. Report: `.parity/report.md`; exit code 1 on any unexplained difference.
   - Known differences are listed in `scripts/parity.ts`: `ACCEPTED` (a field on matching pages) and `REWRITES` (a known string in the old page, replaced before comparing, so everything else is still compared). Each has a reason that the report prints. Current ones: legacy bugs the new site fixes (og:url, relative and redirected links, settings stories rendered as pages, the sitemap's 100-story cap, the `/home` duplicate) and content drift between the live pages and Storyblok, which the migration follows.
   - The web app must run with `TZ=UTC`: dates are formatted on the server, as on the old host.
4. Cutover: freeze edits in Storyblok → `extract` → `load` → parity check on staging → switch DNS → keep the old app for 2 weeks for rollback.

---

## 12. Deployment and environments

| Unit           | Runs as                                                                              | Scales on                  |
| -------------- | ------------------------------------------------------------------------------------ | -------------------------- |
| `frontend/web` | Vercel (or Node container behind CDN)                                                | Traffic, mostly CDN-cached |
| `backend/cms`  | Always-on Node container (Next.js standalone), 1+ replicas; runs the background loop | Editor count (small)       |

| Postgres | Managed (RDS / Neon) | — |
| Redis (optional) | Managed (ElastiCache / Upstash) | — |
| S3 + CDN | AWS S3 + CloudFront | — |

- Environments: `local` (docker-compose), `staging`, `production`. Every environment has its own database, Redis, bucket and secrets.
- CI (GitHub Actions) with Turborepo affected-only runs: lint, typecheck, test, build. Payload and Drizzle migration checks fail the build if the schema changed without a migration.
- Each deployable has its own deploy workflow, triggered by changes under its folder or a package it depends on. Frontend and backend teams ship independently.
- Env vars are validated at startup with Zod (`packages/config/env`). An app refuses to start with missing config.

---

## 13. Observability and testing

- **Logs:** structured JSON (pino) in every app, with a `requestId` passed from the admin → web.
- **Errors:** Sentry in both runtimes (cms, web).
- **Metrics:** job failures, outbox lag, revalidate latency, AI cost per site.
- **Tests:**
  - Unit (Vitest): access rules, path computation, block definitions, outbox handlers.
  - Integration: Payload + Postgres in Docker, including the outbox delivery and background loop.
  - Visual: Storybook stories for every block in `packages/ui`.
  - E2E (Playwright): create page from template → edit → preview → publish → visible on web.
  - Migration parity check (§11) runs against staging before cutover.

**When the page builder moves out of Payload.** If the in-admin builder hits limits (for example multi-user editing, or an editor UI Payload's form state can't support), move it to `frontend/studio`, a Next.js app that uses the Payload REST API through the sdk with the editor's JWT. Because the builder already talks to content only through the sdk and the block registry, this is a move, not a rewrite.

---

## 14. Build plan

Each phase is one or more PRs and ends in something that works.

| Phase                         | Delivers                                                                                                                                                                                                                                                             | Done when                                                                                                    |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **0. Foundations**            | Monorepo scaffold, docker-compose, `packages/config`, CI, empty apps that boot                                                                                                                                                                                       | `pnpm dev` starts cms, api, worker and web locally; CI green                                                 |
| **1. Content core**           | `sites`, `users` with site access, `folders`, `pages`, `media`, `authors`, `redirects`; block system with the existing blocks ported                                                                                                                                 | Editors can create a page in a folder on a chosen site in Payload's default editor                           |
| **2. Public rendering**       | `web` with host → site, path → page, all ported block components, SEO, sitemap, tracking                                                                                                                                                                             | A page created in phase 1 renders on `affordableplans.localhost`                                             |
| **3. Publish pipeline**       | Outbox, worker, revalidation, scheduled publish                                                                                                                                                                                                                      | A publish shows on web in < 5s; a killed worker catches up when restarted                                    |
| **4. Migration + parity**     | Legacy migration script, parity crawler                                                                                                                                                                                                                              | 100% parity on all affordableplans.net URLs on staging                                                       |
| **5. Studio (visual editor)** | In `backend/cms` at `/admin/studio` (first built as `frontend/studio`; see [studio-in-admin.md](studio-in-admin.md)): live preview with click-to-edit, fields from the Payload schema, block tree, rich text, autosave, publish, history ([studio.md](studio.md) §8) | An editor changes a page in the preview and publishes it without opening Payload admin; parity still 127/127 |
| **6. AI generation**          | `api` AI endpoints, worker job, admin AI view, cost tracking                                                                                                                                                                                                         | AI produces a valid draft from a brief; invalid output never reaches Payload                                 |
| **7. Cutover**                | Production deploy, DNS switch, old app read-only                                                                                                                                                                                                                     | affordableplans.net served by the new platform                                                               |
| **8. Second site**            | Onboard the next Adstia site                                                                                                                                                                                                                                         | A new site goes live with config + content only, no code fork                                                |

Forms/quizzes (`forms` collection replacing the 8 hard-coded quiz routes) fit after phase 5, or before cutover if the quiz pages must move at the same time.

---

## 15. Open questions

1. **Hosting.** Vercel for `web` and containers (ECS/Fly/Render) for backend, or everything on one provider?
2. **Which site is second,** and does it need features the current blocks don't cover (for example medicare call tracking with Ringba)?
3. **Locales.** Is any site multilingual? Payload localization is cheap to turn on now and costly to add later.
4. **LLM provider and budget** for AI generation: is there a per-site monthly cost limit?
5. **Review workflow.** Which sites require approval before publishing?
6. **Repo hosting.** Should the GitHub repo live in the `adstia-new` org, like `affordableplans-payload`?
