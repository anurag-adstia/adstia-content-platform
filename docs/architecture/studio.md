# Studio: the visual editor (phase 5)

Status: **draft for review**. Decisions taken with the product owner on 2026-12-06:

- The editor is a **separate app, `frontend/studio`**, with its own Storyblok-like UI. Payload stays the content store, API, auth and back office (this revises design D6).
- The **visual editor comes first**: open a page, see it live, click any part of it to edit it, add and reorder blocks, save, publish. The content list, site dashboard and sites list follow (§10).

The reference is Storyblok's editor as the team uses it today. We copy the workflow, not the look: the studio uses our own styling.

---

## 1. What editors can do (scope of the first milestone)

| Storyblok today                                                 | Studio                                                                                                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Page preview with the fields panel beside it                    | Same: the page as it renders on the site, with the panel on the right                                                                                  |
| Hover a block in the preview: outline and its name              | Same                                                                                                                                                   |
| Click a block in the preview: its fields open in the panel      | Same, including blocks nested in other blocks and blocks embedded in rich text                                                                         |
| Breadcrumb into nested blocks (Page › Carrier wrapper › Card 2) | Same; the breadcrumb also selects the block in the preview                                                                                             |
| Add a block between two blocks, from a picker                   | Same, with "+" in the preview and in the structure tree; the picker lists only the blocks that field allows                                            |
| Reorder, duplicate, delete blocks                               | Same: drag in the tree, or move up/down, duplicate and delete from the block's menu (keyboard accessible)                                              |
| Changes appear in the preview                                   | After each autosave (§5): under 1.5 s from typing to preview                                                                                           |
| Save draft / publish / unpublish / schedule                     | Same, using Payload's drafts, versions and scheduled publish                                                                                           |
| Device sizes                                                    | Desktop, tablet, mobile                                                                                                                                |
| History                                                         | Version list with restore (diff view later)                                                                                                            |
| Someone else is editing the page                                | The page is locked to one editor at a time (Payload document locking), with "X is editing" and take-over                                               |
| Edit the block schema in the browser                            | **Not included.** Block schemas stay in code (`backend/cms/src/blocks`), reviewed like any code. This was agreed earlier for the page-builder roadmap. |

Out of the first milestone, planned next: content list, site dashboard, sites list (§10), shared sections and templates, block thumbnails, AI drafts (phase 6).

---

## 2. Screen

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ ← Content  Car Insurance Discounts  /car-insurance/car-insurance-discounts                │
│            ● Draft — changes not published   Saved 2 s ago      [▭ ▯ ▯]  [History] [Publish ▾] │
├───────────────────────────────────────────────────────────┬──────────────────────────────┤
│                                                           │ Page › Layout › Hero         │
│   live preview (iframe → web in draft mode)               │ ─────────────────────────────│
│                                                           │ [Content] [Style]            │
│   ┌ Hero ───────────────────────────────┐  ← hover: outline│ Heading   [...............] │
│   │                                      │    and name     │ Subtitle  [...............] │
│   └──────────────────────────────────────┘                 │ Image     [pick] [upload]   │
│                    (+)  ← add a block here                 │ Buttons   ▸ Get a quote      │
│   ┌ Rich text ──────────────────────────┐                  │           [+ Add button]    │
│   │                                      │                  │                              │
│                                                           │ [Structure] tab: block tree  │
└───────────────────────────────────────────────────────────┴──────────────────────────────┘
```

- The panel has two tabs: **Fields** (the selected block, or the page's own fields when nothing is selected) and **Structure** (the block tree of the page, for drag-and-drop and quick navigation).
- Page-level settings (name, slug, folder, SEO, authors, related articles) sit under the page's root in the breadcrumb, as in Storyblok's "Config" tab.
- Validation errors show on the field and as a count on the Publish button; clicking the count selects the first block with an error.

---

## 3. Architecture

```
 browser                         studio server (Next.js)            backend/cms (Payload)
 ┌──────────────────────┐  HTTP  ┌────────────────────────┐  REST   ┌───────────────────────┐
 │ studio UI (React)    │──────▶│ /api/* route handlers  │───────▶│ /api/pages, /api/media │
 │  form state, tree    │       │  (backend-for-frontend)│  JWT    │ /api/studio/schema     │
 │  ┌────────────────┐  │       │  httpOnly session      │         │ /api/studio/preview-…  │
 │  │ iframe: web    │◀─┼─ postMessage (origin-checked) ─┐         └───────────────────────┘
 │  │ draft mode +   │  │                                 │
 │  │ studio bridge  │──┘   web reads the draft through the sdk with draft=true
 │  └────────────────┘
 └──────────────────────┘
```

### 3.1 Login and access

- The studio has its own login page. Its server calls Payload's `POST /api/users/login`, keeps the returned JWT in an **httpOnly, Secure, SameSite=Strict cookie on the studio's own domain**, and adds it as `Authorization: JWT …` when it calls the CMS. The browser never holds the token, and the CMS needs no cross-origin cookies.
- Every content request carries the editor's own JWT, so **Payload's access rules decide everything** (site roles, multi-tenant filtering). The studio has no admin key and no bypass.
- Studio `POST`/`PATCH`/`DELETE` routes accept only same-origin requests (Origin check), against CSRF.
- Token refresh uses Payload's `refresh-token` endpoint before expiry. Logout clears the cookie and calls Payload's logout.

### 3.2 The schema the forms are built from

The studio renders forms from the real Payload field configs, so a block added in `backend/cms/src/blocks` appears in the studio with no studio change.

- New CMS endpoint **`GET /api/studio/schema`** (authenticated) returns the page collection's fields and every block, as JSON: name, type, label, description, required, options, min/max, `hasMany`, allowed blocks per blocks field, `relationTo`, relationship `filterOptions` when they are plain queries, and admin layout (row, collapsible, tabs, width).
- Payload configs contain functions that JSON cannot carry. Today they are:
  - **Show/hide conditions** (`admin.condition`, e.g. `isTemplate('legal')`). These helpers will also record a declarative rule (`custom.studio.showWhen`, e.g. `{ template: ['legal'] }` or `{ sibling: 'relatedMode', equals: 'manual' }`) that the studio evaluates.
  - **Validation functions.** The studio checks required, min/max and patterns as you type. Everything else is checked by Payload on save, and its errors (`errors[].path`) are shown on the matching field.
- A **contract test** in the CMS walks every field and fails the build if a condition has no declarative rule, or if any field type has no studio renderer. A field cannot silently disappear from the studio.
- The schema is versioned by a hash of the config; the studio reloads it when the hash changes.

### 3.3 Field renderers

One renderer per field type used today: text, textarea, number, checkbox, select (single and many), radio, date, upload (media picker with search and upload), relationship (search picker that respects `filterOptions`), array, blocks, group, row, collapsible, tabs, and rich text. Each one has unit tests for value in, value out, and errors.

### 3.4 Rich text

- The editor is Lexical (the same engine Payload uses), with the node set our content uses: paragraphs, headings, bullet and numbered lists, quotes (including the "Quick Answer" quotes with a heading), links (custom URL or internal page/author, open in new tab), images, line breaks, horizontal rules, text formats, text colour, and embedded blocks.
- Embedded blocks show as cards in the text. Clicking a card (or the block in the preview) opens its fields in the panel, like any other block.
- **Round-trip guarantee:** a test loads the rich text of every migrated page (110 documents) into the studio editor and serializes it back. The output must equal the input. This proves the studio cannot damage existing content just by opening it.

---

## 4. Preview and click-to-edit

### 4.1 Draft preview

1. The studio asks the CMS for a preview token: `POST /api/studio/preview-token { pageId }`. The CMS checks that the editor can read that page, then returns an HMAC-signed token (`{pageId, siteId, userId, exp}`, 10 minutes, `PREVIEW_SECRET`, shared only by the CMS and web). This is design §7.3, unchanged.
2. The iframe loads `web /api/preview?token=…`. Web verifies the token, turns on Next.js draft mode, and redirects to the page path on the page's site.
3. In draft mode, web reads the latest draft (`draft=true`, never cached) and adds the studio bridge (§4.2). Outside draft mode, nothing changes. **The public HTML stays byte-for-byte what it is now**, and the parity crawler (127/127) must still pass after this work.

### 4.2 The bridge: hover, click, select

- In draft mode only, `BlockRenderer` wraps each block in a marker: `<div data-studio-path="layout.3" data-studio-block="heroSection" style="display:contents">`. `display: contents` leaves the layout untouched. The outline is drawn from the union of the children's boxes.
- The path is the **Payload field path** (`layout.3`, `layout.3.carrierCard.1`; blocks inside rich text use `content` + the block's id). The same path is used for form state, Payload's validation errors and selection, so all three always agree. Container blocks pass their path to their children through the block context.
- A small client script, loaded only in draft mode, draws the hover outline and label, the "+" insert points, and the selected outline. On click it sends `{ type: 'studio:select', path }` to the parent window.
- The studio sends `studio:select` (from the tree or breadcrumb: scroll into view and outline) and `studio:refresh` (after a save) to the iframe.
- Both sides check `event.origin` against the configured studio and web origins, and ignore anything else.
- **Coverage test:** every block fixture is rendered in draft mode, and the test fails if any nested block has no marker. A block cannot be unclickable by accident.

### 4.3 Why the preview refreshes after autosave instead of rendering unsaved data

Storyblok sends the unsaved JSON into the page, and the page re-renders it in the browser. Our blocks are React Server Components that fetch on the server (for example the carrier data API), so doing that would need a second, client-side copy of every block. Instead:

- The studio autosaves the draft 800 ms after the last change (the interval Pages already uses).
- When the save returns, the studio sends `studio:refresh`, and the preview re-renders on the server with `router.refresh()`. Scroll position is kept.
- Target: under 1.5 s from the last keystroke to the updated preview. This will be measured in the end-to-end test, not assumed.

If that latency proves too slow in real use, the fallback is a server preview route that renders posted (unsaved) JSON with the same server components. It is not built in the first milestone.

---

## 5. Saving, publishing, versions

- **Autosave** writes a Payload draft version (`PATCH /api/pages/:id?draft=true&autosave=true`). The status bar shows Saving / Saved / Error, plus "changes not published" whenever the draft differs from the published version.
- **Publish** saves with `_status: 'published'`. This runs the full validation and the existing outbox, so the site updates within seconds. **Unpublish** and **schedule** use Payload's own features (scheduled publish is already built, phase 3).
- **History** lists Payload versions (author, time, published or not). Restoring one makes it the current draft; it is not published until someone publishes it.
- **Locking** uses Payload's document locking: opening a page takes the lock, and another editor sees "X is editing" with the option to take over. Real-time co-editing is out of scope.
- **Lost connection:** unsaved changes are kept in the browser (IndexedDB) until the save succeeds, and the studio warns before closing a tab with unsaved changes.

---

## 6. Repo and boundaries

- New app **`frontend/studio`** (Next.js, TypeScript, port 3002), deployed on its own (e.g. `studio.<company domain>`).
- It reads and writes content only through `packages/sdk` (design D10), extended with authenticated calls, and never imports `backend/*`. The boundary check enforces this.
- Shared types come from `packages/types`, and block slugs and tiers from `packages/blocks`.
- Changes in other apps:
  - `backend/cms`: the schema and preview-token endpoints, declarative conditions, and the contract test.
  - `frontend/web`: the preview route, draft mode, markers and the bridge script, all only in draft mode.
- New env vars: `STUDIO_ORIGIN` (cms CORS, web postMessage check), `PREVIEW_SECRET` (cms and web), `CMS_URL` and `WEB_URL` (studio). All are validated at start-up like the others.

---

## 7. Testing

| Level                   | What it proves                                                                                                                                                                                                                                                    |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit                    | Every field renderer; path helpers; declarative conditions; message validation (origin, shape)                                                                                                                                                                    |
| Contract (CMS)          | Every Payload field serializes to the studio schema with a renderer and, if conditional, a declarative rule                                                                                                                                                       |
| Rich-text round-trip    | All 110 migrated documents load into the studio editor and serialize back unchanged                                                                                                                                                                               |
| Marker coverage (web)   | Every block, nested or embedded, is selectable in draft mode                                                                                                                                                                                                      |
| Parity (web)            | Public pages unchanged: the crawler still reports 127/127                                                                                                                                                                                                         |
| End-to-end (Playwright) | Log in → open a page → click a block in the preview → its fields open → change the heading → preview updates within 1.5 s → publish → the public page shows it. Also: add, reorder and delete a block; an editor without access to the site cannot open its pages |

---

## 8. Milestones (each one PR, each ends in something that works)

1. **Preview foundation.**
   - CMS: preview-token endpoint, schema endpoint, declarative conditions, contract test.
   - Web: preview route, draft mode, markers and bridge, marker coverage test.
   - Done when: the parity crawler still passes, and a draft opened with a token shows outlines and sends select messages.
2. **Studio shell.** Login (BFF), open a page by id, preview with hover/click selection, breadcrumb, read-only fields panel. _Done when_ clicking any block in the preview shows its fields.
3. **Editing.** All field renderers except rich text and blocks, autosave, error mapping, preview refresh. _Done when_ editing a field updates the preview within 1.5 s.
4. **Blocks.** Structure tree, add (picker), drag and keyboard reorder, duplicate, delete. _Done when_ an editor builds a page section by section without leaving the studio.
5. **Rich text.** Lexical editor with links, images and embedded blocks, and the round-trip test over migrated content.
6. **Publishing.** Publish, unpublish, schedule, history and restore, document locking, offline safety. _Done when_ the end-to-end test passes.

After milestone 6, editors can do all their daily page editing in the studio. Payload admin stays available for users, sites, redirects and settings until the studio covers them.

---

## 9. Risks

| Risk                                                                         | How it is handled                                                                                 |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| The studio's forms drift from Payload's fields                               | The forms are generated from the live schema, and the contract test fails on anything unsupported |
| Rich-text editing changes content that is only opened                        | Round-trip test over all migrated content                                                         |
| Preview latency after autosave feels slow                                    | Measured in E2E; fallback is server rendering of unsaved JSON (§4.3)                              |
| The bridge changes public pages                                              | Markers and the script exist only in draft mode; the parity crawler checks it                     |
| Re-implementing what Payload admin gives for free (forms, validation, locks) | Server validation, versions, locks and scheduling stay in Payload; the studio only presents them  |

---

## 10. After the visual editor (from the Storyblok screenshots)

1. **Content list** (per site): folders and pages in one table with name and slug, status, template, last update and author. Search, filters (template, status, author), sort, favourites, bulk actions, "Create new" (page from template or folder).
2. **Site dashboard:** counts (pages, media, blocks in use, folders, users), recent activity (who created, changed, published or deleted what), "my last edits" and "assigned to me" once review workflow exists.
3. **Sites list:** every site the user can access, with last update and quick open. This is Storyblok's "Spaces".

Each gets its own short design before it is built.

---

## 11. Questions for the product owner

1. **Studio address:** a subdomain such as `studio.adstia.com`, or a path on the CMS domain?
2. **Payload admin access:** keep it for everyone during the transition, or only for site admins once the studio covers page editing?
3. **Block picker thumbnails:** generated screenshots of each block (automatic, always current) or hand-made images?
