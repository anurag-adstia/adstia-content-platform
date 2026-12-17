# Studio: the visual editor (phase 5)

Status: **draft for review**. Decisions taken with the product owner on 2026-12-06:

- The editor is a **separate app, `frontend/studio`**, with its own Storyblok-like UI. Payload stays the content store, API, auth and back office (this revises design D6).
  - **Revised 2026-12-06:** the studio moves into Payload's admin (full-screen custom views at `/admin/studio/…`, one login). See [studio-in-admin.md](studio-in-admin.md). Everything below about what the editor does still applies.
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
│   live preview (iframe → web, preview token)              │ ─────────────────────────────│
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
 │  │ preview token +│  │                                 │
 │  │ studio bridge  │──┘   web reads the draft through the CMS preview-page endpoint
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
  - **Show/hide conditions** (`admin.condition`). Every condition is written as `showWhen(rule)` (`backend/cms/src/lib/showWhen.ts`), which builds the Payload condition from a declarative `ShowRule` (`packages/blocks`: `{ field, from?: 'document' | 'siblings', in | notIn | truthy }` or `{ any: [...] }`) and records the rule, so the schema carries it and the studio evaluates the same rule with the same code (`evaluateShowRule`).
  - **Relationship filters.** The multi-tenant plugin wraps `filterOptions` in a function. Fields declare their query with `studioFilter(query)`, which keeps a plain copy in `custom.studio.filterOptions`; fields the plugin scopes to the site are marked `sameSite`.
  - **System fields** (`site`, `_status`) are not sent as form fields: the studio sets the site from the page and publishes through its own buttons.
  - **Validation functions.** The studio checks required, min/max and patterns as you type. Everything else is checked by Payload on save, and its errors (`errors[].path`) are shown on the matching field.
- A **contract test** in the CMS walks every field and fails the build if a condition has no declarative rule, a relationship filter has no plain copy, rich text does not list its allowed blocks, or any field type is unknown. A field cannot silently disappear from the studio.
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

1. The studio asks the CMS for a preview token: `POST /api/studio/preview-token { pageId }`. The CMS reads the page with the editor's own access (a page of another site is a 404), then returns an HMAC-SHA256-signed token (`{pageId, siteId, userId, exp}`, 30 minutes, `PREVIEW_SECRET`, shared only by the CMS and web) with the page's path.
2. The iframe loads the page on its site with the token in the URL: `https://<site>/<path>?studio-preview=<token>`. **No cookie is used.** A draft-mode cookie would be a third-party cookie inside the studio's iframe, which browsers block; a URL token also keeps each preview tab independent. (Changed from the first draft of this design, which used Next.js draft mode.)
3. Web verifies the signature and expiry itself, checks that the token's site is the site being served, and reads the draft from **`GET /api/studio/preview-page?token=…`** on the CMS (never cached). The CMS verifies the token again, loads the user and reads the page **with that user's current access**, so removing an editor from a site ends their previews at once. Web holds no CMS key.
4. A preview is `noindex`, sends no analytics (GTM and the other trackers are off), and skips the published page's JSON-LD. A missing, expired or forged token simply shows the public page.
5. Outside a preview nothing changes: **the public HTML stays what it is now** (no `data-studio` attribute anywhere), and the parity crawler still passes 127/127.

### 4.2 The bridge: hover, click, select

- In a preview only, `BlockRenderer` wraps each block in a marker: `<div data-studio-path="sections.3" data-studio-kind="block" data-studio-name="heroSection" style="display:contents">`. `display: contents` leaves the layout untouched; the outline is drawn from the box of the marker's contents.
- Parts of the page that are fields, not blocks (the hero, an article's section groups), get a field marker (`data-studio-kind="field"`, a readable name) through `StudioRegion`.
- The path is the **Payload field path** (`sections.3`, `sections.3.innerSection.1`). A block inside rich text uses the rich-text field's path and the block's id: `sections.1.innerSection.1.items.0.content#<id>`. Paths are computed once per request from the page document (`collectBlockPaths`), keyed by block object, so blocks need no path props. Populated documents (other pages, authors, media) are not entered. The same path is used for form state, Payload's validation errors and selection.
- The bridge (`StudioBridge`, loaded only in a preview with `STUDIO_ORIGIN` set) draws the hover outline with the block's name and the selected outline, and posts messages to the studio (types in `packages/sdk`, `studio.ts`): `ready` (with every marker on the page), `hover` and `select` (with `{ path, kind, name }`). The "+" insert points come with milestone 4.
- Clicks select; forms do not submit. Other controls (tabs, accordions) keep working, so content behind them can be reached and selected.
- Links are opened by the studio, as in Storyblok: the preview posts `link` with the address (its own `studio-preview` token removed) and the frame stays where it is, since its token shows one page's draft. A page or author of the site (matched by its draft path; absolute links to the site's own domain, with or without www, count) opens in the editor, saving first as leaving always does. An address with no page in Content (a quiz, a redirect) shows a notice offering it in a new tab. Other http(s) sites open in a new tab from the studio, since the preview's sandbox cannot open one. Anchors on the same page scroll; `mailto:`, `tel:` and the like do nothing.
- The studio sends `select` (from the tree or breadcrumb: scroll into view and outline) and `refresh` (after a save: `router.refresh()`).
- Both sides check `event.origin` (and the preview checks that the sender is its parent window), and ignore anything else.
- **Coverage:** a unit test renders a page with blocks at every depth (sections, inner blocks, tabs, a block inside rich text) and checks every one has its marker and path. A check over the 107 migrated pages found every block selectable: 4,345 directly and 899 through the block that contains them (tab contents, card internals); the only blocks not on a page are carrier widget contents, which are shown on other pages.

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
  - `frontend/web`: the token preview, markers and the bridge script, all only in a preview.
- New env vars: `STUDIO_ORIGIN` (cms CORS, web postMessage check), `PREVIEW_SECRET` (cms and web), `CMS_URL` and `WEB_URL` (studio). All are validated at start-up like the others.

---

## 7. Testing

| Level                   | What it proves                                                                                                                                                                                                                                                    |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit                    | Every field renderer; path helpers; declarative conditions; message validation (origin, shape)                                                                                                                                                                    |
| Contract (CMS)          | Every Payload field serializes to the studio schema with a renderer and, if conditional, a declarative rule                                                                                                                                                       |
| Rich-text round-trip    | All migrated rich text (6,182 values) loads into the studio editor and serializes back unchanged, apart from Lexical's named normalizations (§8, milestone 5)                                                                                                     |
| Marker coverage (web)   | Every block, nested or embedded, is selectable in a preview                                                                                                                                                                                                       |
| Parity (web)            | Public pages unchanged: the crawler still reports 127/127                                                                                                                                                                                                         |
| End-to-end (Playwright) | Log in → open a page → click a block in the preview → its fields open → change the heading → preview updates within 1.5 s → publish → the public page shows it. Also: add, reorder and delete a block; an editor without access to the site cannot open its pages |

---

## 8. Milestones (each one PR, each ends in something that works)

1. **Preview foundation.**
   - CMS: preview-token endpoint, schema endpoint, declarative conditions, contract test.
   - Web: token preview, markers and bridge, marker coverage test.
   - Done when: the parity crawler still passes, and a draft opened with a token shows outlines and sends select messages.
2. **Studio shell.** Login (BFF), open a page by id, preview with hover/click selection, breadcrumb, read-only fields panel. _Done when_ clicking any block in the preview shows its fields.
   - Built as (decisions taken while designing the milestone):
     - **Session:** the studio's login form is a Server Action that calls Payload's login through `packages/sdk` and stores Payload's JWT in an httpOnly, SameSite=Lax cookie (Secure outside local development) that expires with the token. Lax, not the Strict of §3.1: with Strict, following a link to the studio from email or Slack would arrive signed out; cross-site form posts are refused anyway (below). `proxy.ts` sends signed-out visitors to `/login?next=…` and refreshes the token through Payload's `refresh-token` when less than 15 minutes are left; Server Actions refresh it the same way, so an editor who stays on one page keeps their session. Every server read sends the editor's own JWT; the studio holds no CMS key. Server Actions are same-origin only (Next.js checks Origin against Host), which is the CSRF check of §3.1.
     - **Schema types** (`StudioField`, `StudioBlock`, `StudioSchema`) move to `packages/sdk`, so the CMS and the studio share one definition.
     - **Preview address:** the page on its site's primary domain over https. `WEB_URL` overrides it for local development and staging, where one web server answers for the site.
     - **Preview token renewal:** tokens last 30 minutes; the studio asks for a new one 5 minutes before expiry and reloads the preview (scroll is lost once every 25 minutes; acceptable until it proves annoying).
     - **Selection model:** the selected path is the same Payload path the preview sends. A pure function resolves it against the schema and the draft into the breadcrumb (Page, then every block on the way, then the selected field area) and the fields to show. Unknown or stale paths fall back to the page.
     - **Fields panel (read-only):** the page's own fields when nothing is selected (Content, and Settings for the fields Payload shows in its sidebar); otherwise the selected block's fields. Show/hide rules use the same `evaluateShowRule` as the CMS. Blocks inside a blocks field, array rows and blocks embedded in rich text are listed and clickable, which selects them in the preview too.
     - **Device sizes:** desktop (full width), tablet (768 px), mobile (390 px).
     - **Opening a page:** `/` lists the 50 most recently changed pages the editor can read, until the content list of §10 replaces it. A page opens at `/pages/<id>`.
3. **Editing.** All field renderers except rich text and blocks, autosave, error mapping, preview refresh. _Done when_ editing a field updates the preview within 1.5 s.
   - Built as (decisions taken while designing the milestone):
     - **Form values are the stored shape.** The editor loads the draft at depth 0 (ids, not populated documents), so what it sends back is exactly what Payload stores and nothing changes by accident. Names and thumbnails of referenced documents (authors, media, pages) are looked up separately, once on load and again when a picker chooses one.
     - **What a save sends:** only the top-level fields that changed (e.g. `heroSection`, `pageSection`), as `PATCH /api/pages/:id?draft=true&autosave=true`. Payload keeps one autosave version per draft (the Pages config already autosaves every 800 ms), so typing does not fill the version history.
     - **When:** 800 ms after the last change. One save at a time; changes made during a save go in the next one. A network failure is retried after 2, 5, then 10 s; a refusal (4xx) stops and shows Payload's message. A 401 means the session ended: the editor is asked to sign in again and nothing typed is lost while the tab stays open.
     - **Local edits win.** A save's response never overwrites what the editor is typing; only values the server works out itself (the page's path, status, last update) are taken from it.
     - **Errors:** Payload's validation errors (`errors[].path`) are shown on their fields, with a count in the status bar. The studio also checks as you type: length and number limits at once, required fields once the field has been touched. These do not stop a draft from saving (Payload does not validate drafts either); publishing (milestone 6) runs the full validation.
     - **Preview:** after every successful save the studio sends `refresh`, and the preview re-renders the draft on the server. The time from the last keystroke to the updated preview is measured in the browser test.
     - **Fields:** text, textarea, number, checkbox, select (one or many), radio, date (edited and shown in UTC, said on the field), relationship and upload (a search picker that only lists documents of the page's site, applies the field's filter and shows media thumbnails), hasMany text as tags; group, row, collapsible and tabs as layout. Read-only fields are shown but cannot be changed.
     - **The schema** also describes the collections fields can point to (`collections`: labels, title field, whether it is an upload, whether it belongs to a site), so pickers need no per-collection code.
     - **Not in this milestone:** adding, removing and reordering array rows and blocks (milestone 4, with the same list controls for both), editing rich text (milestone 5), and uploading new files (milestone 5, which needs it for images in text too). Leaving the page while a change is unsaved shows the browser's warning.
4. **Blocks.** Structure tree, add (picker), drag and keyboard reorder, duplicate, delete. _Done when_ an editor builds a page section by section without leaving the studio.
   - Designed as (2026-12-06; the product owner chose Undo over a confirmation, and a tree of blocks and array rows):
     - **Lists.** Blocks fields and array fields get the same controls; the only difference is that a blocks row has a type, picked when it is added. Articles are built from rows of an array (`contentSections`, each with its own blocks), so arrays are not a lesser case. Blocks embedded in rich text are added, moved and deleted inside the text, which is milestone 5; here they stay as they are (selectable, editable).
     - **One change, one value.** Every structural change (add, move, duplicate, delete) replaces the whole list at its path through the same `setValue` as a field edit, so autosave, the top-level-key save and the preview refresh need nothing new. Pure functions in `lib/lists.ts` (`insertRow`, `moveRow`, `duplicateRow`, `removeRow`, `newRow`) do the work and are unit-tested.
     - **New rows** get the field's and every nested field's `defaultValue`, empty lists, and an `id` made in the browser (24 hex characters, the shape Payload makes), so the row has a stable key and preview path before its first save. Required fields may stay empty: drafts save anyway, and Publish reports them (as now).
     - **Duplicate** copies the row with fresh ids on it and on every row inside it (nested arrays, blocks, and blocks embedded in its rich text), so no two rows ever share an id. It is inserted right after the original and selected.
     - **Paths follow the content.** Paths hold indexes (`layout.3`), so a structural change remaps what refers to rows of that list: the selection follows its row (or goes to the list's parent when its row is deleted); touched fields and Payload's field errors under the list move with their rows. The preview re-announces its markers after the refresh, as it does now.
     - **Limits.** Add and Duplicate are disabled at `maxRows`, with the reason as a tooltip. Deleting below `minRows` is allowed (drafts are not validated); the list says "At least N" and Publish refuses, as for any field.
     - **Delete** happens at once, with an **Undo** notice for 10 s: the change autosaves either way, and Undo puts the row back where it was and saves again. History (milestone 6) is the longer safety net.
     - **Where the controls are:**
       - _Fields panel:_ each list shows its rows (as now) with a row menu (Move up, Move down, Duplicate, Delete), a drag handle, and **+ Add** at the end of the list (and between rows on hover). For a blocks field, Add opens the picker; for an array it adds a row at once.
       - _Selected block:_ the panel header gets the same menu, so a block selected in the preview can be moved, duplicated or deleted without finding it in a list.
       - _Layers_ (left rail, studio-admin.md §6): the page's tree: every list with its rows, blocks and array rows alike (articles are arrays of sections). Click selects (and scrolls the preview to it); rows expand and collapse; drag to reorder within a list; the selected row is highlighted and kept in view.
       - _Preview:_ hovering a block shows **+** above and below it; clicking one opens the picker to insert there. Only blocks in a blocks field get them (not field areas, not blocks embedded in rich text). The bridge posts a new message `insert { path, where: 'before' | 'after' }`; nothing changes outside a preview.
       - _Blocks_ (left rail): opens the picker for "after the selected block" (or the end of the list that contains the selection); when nothing in a blocks field is selected it asks which list first. It is the picker, not a second way of building.
     - **Picker:** a dialog listing only the blocks that list allows, with search (label and slug) and grouped as in `packages/blocks` (Content, Charts, Carrier cards, Page sections; a `BLOCK_GROUPS` map is added there). One click inserts and selects the new block, so its fields open. Thumbnails come later (page-builder roadmap step 5).
     - **Reordering:** drag with the handle (native HTML drag and drop, within one list only; no new dependency), Move up / Move down in the row menu, and the keyboard: with a row focused, Alt+↑ / Alt+↓ moves it, ⌘D / Ctrl+D duplicates, Delete / Backspace deletes. The shortcuts panel lists them. Moving between different lists is not offered (a block may not be allowed in the other list; cut and paste is a later step).
     - **Not in this milestone:** adding, moving or deleting blocks inside rich text (milestone 5); copy and paste of blocks between pages; block thumbnails.
     - **Tests:** unit tests for every list function (insert, move, duplicate with fresh nested ids, remove, path remapping of selection, touched and errors, limits) and for the new bridge message; a browser test on the parity data that builds a page from an empty draft (add a section from the picker, add blocks inside it, reorder by keyboard and by drag, duplicate, delete and undo, publish) and checks the preview after each step; the parity crawler still reports 127/127.
5. **Rich text.** Lexical editor with links, images and embedded blocks, and the round-trip test over migrated content.
   - Designed as (2026-12-06; the product owner chose one brand-blue colour button):
     - **What the content holds** (survey of the 2,364 rich-text values in the migrated data): paragraphs, headings (h2 826, h3 673, h4 13, h5 2), bullet and numbered lists (3 nested), quotes (6 with a heading inside: the "Quick Answer" boxes), links (603 internal to pages, 393 custom URLs, 29 in a new tab), 1,462 embedded blocks of 19 types, 72 line breaks, 5 horizontal rules, 2 images, and text formats bold, italic, underline. 653 text runs carry a colour style (651 of them `#077DFF`), which the site renders. Some shapes come from the Storyblok migration and are not what Lexical makes itself: paragraphs and quotes inside list items, links inside headings, left alignment on 17 nodes.
     - **Editor:** Lexical 0.50, the version Payload uses, with the same node classes Payload registers where Lexical has them (paragraph, heading, quote, list, list item, line break, horizontal rule) and studio nodes written to Payload's JSON for the three Payload adds: **link** (`fields: { linkType: 'custom' | 'internal', url, doc: { relationTo, value }, newTab }`, version 3), **block** (`fields` = the block's data, with `id` and `blockType`) and **upload** (`relationTo`, `value`). So what the studio writes is what Payload's admin writes, and either can open the other's text.
     - **Nothing changes by opening.** The editor writes the field only after an edit by the editor (a Lexical update that changes the content); loading, focusing and selecting never do. The **round-trip test** loads every rich-text value of the migrated data into the studio's editor (headless) and serializes it back. The result must equal the input, apart from six normalizations that Lexical (and so Payload's own admin) always applies, which the test names and counts: keys set to `undefined` are dropped, paragraphs get `textFormat`/`textStyle`, neighbouring text runs with the same format merge, a paragraph inside a list item is unwrapped, list items get `indent`, and neighbouring lists of the same type merge with their items renumbered. None changes what the page shows. Result on the parity data (2026-12-06): all 6,182 values (2,364 fields and the rich text inside their embedded blocks) pass; 11 merge text runs, 11 unwrap a list paragraph, 45 merge lists. Unknown node types or fields fail the test instead of being dropped. The test runs as a script against the CMS (`pnpm --filter @adstia/studio rich-text:roundtrip`), and a fixture with one example of every shape above runs in the unit tests, so CI covers each shape without a database.
     - **Toolbar** (fixed, above the text, as in Payload's admin): paragraph / H2 / H3 / H4 (an h5 already in the content is kept and shown as such), bold, italic, underline, link, bullet list, numbered list, quote, horizontal rule, **+ Block**, image. Keyboard: ⌘B / ⌘I / ⌘U, ⌘K for a link, ⌘Z / ⌘⇧Z for the text's own undo; Markdown shortcuts (`## `, `- `, `1. `, `> `) as Lexical offers them.
     - **Colour:** existing colours are always kept. One toolbar button turns the selected text brand blue (`#077DFF`, the colour the content already uses) or back to normal; there is no free colour picker, so text stays on brand.
     - **Links:** ⌘K or the toolbar opens a small form: _Internal page_ (search the site's pages and authors, as the relationship picker does) or _URL_, and _Open in a new tab_. Clicking a link in the text shows its address with Edit and Remove.
     - **Blocks in text:** shown as cards in the text (block name and summary line). Clicking a card selects the block: its fields open in the panel and the preview outlines it, as today. **+ Block** inserts at the cursor, from the picker limited to the blocks that text allows (its tier). A card's menu has Move up, Move down (past the neighbouring paragraph or block), Duplicate (fresh ids, as for list rows) and Delete (with Undo, as for list rows); Layers offers the same menu for blocks in text. Drag and drop inside the text is not in this milestone.
     - **Images and uploads:** the image button inserts an upload node from the media picker, which gets **Upload**: choose a file (PNG, JPEG, WebP, GIF, AVIF and PDF, up to 10 MB; SVG is refused because it can carry scripts), enter its alt text (required by the CMS for new files), and it is uploaded to the page's site with the editor's own access, then chosen. The same Upload is added to every upload field's picker (milestone 3 left it out).
     - **Where it is edited:** in the panel, where the read-only excerpt is today. Long articles have more room in the Form view (full width, no preview). Changes save and refresh the preview like any field (800 ms after the last keystroke).
     - **Not in this milestone:** tables, text alignment controls (existing alignment is kept), comments, AI drafts, drag and drop of blocks inside text.
     - **Tests:** unit tests for each node's JSON in and out, the link form, the block-in-text operations (insert, move, duplicate with fresh ids, delete and undo) and the upload action's checks; the round-trip script over all migrated rich text; a browser test that edits a paragraph, makes a link to another page, inserts a block from the toolbar, moves it, uploads an image, publishes, and checks the public page.
   - **Done** (2026-12-06): browser test on parity: Markdown shortcuts, brand blue and bold on a selection, a link to another page, **+ Block** at the cursor (FAQ) with move up, duplicate, delete and Undo, an image uploaded (refused without alt text first), ⌘Z, reload with the same text, publish refused until the legal title was filled, then published; the public page shows the link, the blue bold words, the list and the image with its alt text, and no studio markup. No console errors. Fixed on the way: **+ Block** and Image used the selection remembered for an earlier link and replaced the selected words; they now use the current one and always insert after a selection, never in place of it.
6. **Publishing.** Publish, unpublish, schedule, history and restore, document locking, offline safety. _Done when_ the end-to-end test passes.
   - **Done** (2026-12-07), each with Payload's own mechanism, so the studio and Payload's form agree:
     - **Locking:** opening a page takes Payload's lock. Another editor (in the studio or Payload's form) sees "X is editing this page" with **Take over** or **Back to content**. Saves pass `overrideLock: false`, so Payload refuses a save while someone else holds the lock (423). Payload drops the lock on every save, so the studio takes it again. An open page checks every 30 s. Losing the lock shows who took it; the changes since are kept and save on Take over.
     - **History** (right rail): the page's versions, newest first, and **Restore**, which makes a version the current draft (the live page changes only on publish). Payload keeps one autosave version and overwrites it, so the first save of each editing session (opening or taking over the page) is a regular draft version: each session keeps its own entry.
     - **Schedule…** (Publish menu): publish or unpublish at a time in the editor's own time zone, with Payload's `schedulePublish` jobs, run as the editor; only editors who may publish the page can schedule or cancel. The list shows what is scheduled, with Cancel.
     - **Offline safety:** changed fields are kept in the browser (`localStorage`, not IndexedDB: one page's changes are small) until saved. On opening the page they are offered back (Restore them, Discard), unless the page was saved after them or already has them.
     - **Fixed on the way:** `showWhen` rules are now tagged on the condition function (a global symbol), not kept in a module-level map. Since the studio runs inside the CMS, Next loads that module in more than one bundle, and the content list failed to build the schema.
     - **Tests:** integration tests for locks, take-over, restore and scheduling (including a reviewer, who may not schedule); unit tests for autosave's locked state and the browser copy. Browser test on parity with two editors: lock, take over both ways, Payload's form showing the lock, History restore, schedule and cancel, and changes coming back after a crash. No console errors.

After milestone 6, editors can do all their daily page editing in the studio. Payload admin stays available for users, sites, redirects and settings until the studio covers them.

---

## 9. Risks

| Risk                                                                         | How it is handled                                                                                 |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| The studio's forms drift from Payload's fields                               | The forms are generated from the live schema, and the contract test fails on anything unsupported |
| Rich-text editing changes content that is only opened                        | Round-trip test over all migrated content                                                         |
| Preview latency after autosave feels slow                                    | Measured in E2E; fallback is server rendering of unsaved JSON (§4.3)                              |
| The bridge changes public pages                                              | Markers and the script exist only in a preview; the parity crawler checks it                      |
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
