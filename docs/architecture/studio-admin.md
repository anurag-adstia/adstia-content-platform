# Studio: the admin flow (sites, dashboard, content list, editor chrome)

Status: **agreed** on 2026-12-06. The product owner chose: add the activity log (§7); leave out Storyblok features with no equivalent rather than show them disabled (§9); keep autosave with a "Save now" button (§6); build this admin flow before the remaining editor milestones (§10).

> **Where it lives (2026-12-06):** these screens move into Payload's admin at `/admin/studio/…`; see [studio-in-admin.md](studio-in-admin.md). Their design here is unchanged.

Requested by the product owner on 2026-12-06 with four Storyblok screenshots: the Spaces list, a space's Dashboard, the Content list, and the page editor. This document maps each screen to our platform, says where each number and list comes from, and lists what is left out and why. It extends `studio.md` §10, which planned these screens after the visual editor; they now come first.

We copy Storyblok's **flow and layout**, not its brand: our own name, colours and icons.

---

## 1. The flow

```
Sign in ─▶ Sites ─▶ Site: Dashboard ─▶ Content ─▶ Page editor
             │            │                │            │
             │            ├─ Content       ├─ folders   ├─ left rail: Form · Layers · Blocks
             │            ├─ Block library │            ├─ preview (devices, address)
             │            ├─ Assets        │            ├─ right rail: Edit · Info · Config · History
             │            └─ Settings      │            └─ top bar: status · History · Publish
             └─ (super-admins) Add site    └─ Create new: page · folder
```

URLs: `/` (sites) → `/sites/<slug>` (dashboard) → `/sites/<slug>/content[/<folder path>]` → `/sites/<slug>/pages/<id>` (editor). The site is part of every URL, so links can be shared and the back button works. The current `/pages/<id>` redirects to the new address.

## 2. Shell (every screen except the editor)

A dark left sidebar, as in Storyblok:

- **On the sites list:** "Sites", then at the bottom the user's initials and "My account" (sign out).
- **Inside a site:** "← <site name>" (back to sites), Dashboard, Content, Block library, Assets, Settings; the account at the bottom. The sidebar can be collapsed to icons (remembered in the browser).
- Only items the user can use are shown (Settings: site admins and super-admins).

## 3. Sites list (Storyblok "Spaces")

- Title "Sites", **search** (name or domain), **sort** (last updated, name), and for super-admins **Add site** (name, slug, first domain; created in Payload with the same validation as the admin).
- A section "My sites · <count>", then one **card per site the user can access**: name, star (favourite), "⋯" menu (Open, Open dashboard, Visit site), the user's role on the site ("Super-admin", "Site admin", "Editor", "Reviewer"; Storyblok shows member avatars, but editors may only read their own user record), "Updated <time> ago" (the latest change to any page of the site), and the primary domain · status ("Active"/"Inactive", in red when inactive, like Storyblok's "Trial expired").
- Favourites are listed first.

## 4. Site dashboard

- Title = site name; "Last updated by <name> <time> ago · <date>" (from the activity log, §7).
- **Site details** banner (replaces Storyblok's plan banner, which has no equivalent): primary domain, status, number of domains, "Visit site".
- **Count cards**, each linking to its screen: Pages, Assets, Blocks (block types available), Content folders, Authors, Users (members with a role on the site), Redirects.
- **Activity**, with tabs **Team** (everything on the site, newest first) and **My last edits**: icon (created, updated, published, unpublished, deleted), initials, "<name> <did> <page>", the page's path, time ago. Each entry opens the page (unless deleted). "Assigned to me" and "My mentions" need review workflow and comments, which do not exist yet (§9).

## 5. Content list

- Title = site name, **Create new** (Page: name, slug, template, folder → opens the editor; Folder: name, parent).
- **Search** (at least 2 characters; name, slug and path), **Filter** (template, status, author, last editor), **Sort** (default = folders first then name; last update; name), **Favorites** toggle.
- **Folders:** a folder row opens it; a breadcrumb shows where you are; "Up" returns.
- Table columns: checkbox · status icon (published / draft / changed since published; folders get a folder icon) · **Name** with slug under it · **Template** (Storyblok's "Content type") · **Last update** · **Last editor** initials (Storyblok's "Author" column shows who last changed the page; the page's byline authors are a different thing) · star.
- **Bulk actions** for checked rows: Publish, Unpublish, Move to folder, Delete (with confirmation and a count). Each runs with the user's own access; rows the user may not change are reported, not silently skipped.
- 50 rows per page with "Load more"; the URL keeps search, filters and sort.

## 6. Page editor chrome

> **Revised 2026-12-07:** the editor now lives inside Content, with the site's sidebar as icons and a breadcrumb top bar; see [studio-editor-in-content.md](studio-editor-in-content.md).

The editor from `studio.md` (preview + fields) gets Storyblok's frame:

- **Top bar:** page name and slug · save status (autosave stays: "Saved 3 s ago"; Storyblok's Save button becomes "Save now", which saves at once) · **History** · avatar of who else has the page open (milestone 6, locking) · open the page in a new tab · status icon · **Publish ▾** (Publish, Unpublish, Schedule).
- **Left rail:** **Form** (fields full width, no preview), **Layers** (the block tree, milestone 4), **Blocks** (the block picker, milestone 4), **Content** (the content list in a drawer, to jump to another page), keyboard shortcuts at the bottom.
- **Preview toolbar:** Desktop / Mobile / Full screen, and the page's public address.
- **Right rail:** **Edit** (the fields panel, as now), **Info** (id, path, template, status, created, last update and by whom, first published), **Config** (the page settings Payload keeps in its sidebar: slug, folder, template, source, dates), **History** (versions, milestone 6). The panel title is the template ("Legal Page") or the selected block's name.

Publishing, history and locking are milestone 6 of `studio.md`; this chrome gives them their places, and **Publish moves earlier**, into the chrome step, because an editor flow without it is not usable on its own.

## 7. Activity log (new, in the CMS)

Nothing records **who** changed content today: Payload versions and the outbox carry no user. A new collection **`activity`** (site-scoped, read-only for everyone, written only by hooks):

| Field     | Content                                                              |
| --------- | -------------------------------------------------------------------- |
| site      | the document's site                                                  |
| user      | `req.user` (null for imports and scheduled jobs: shown as "System")  |
| action    | created · updated · published · unpublished · deleted · moved        |
| document  | collection + id, and its name and path at the time (kept if deleted) |
| createdAt | when                                                                 |

- Written in the same transaction as the change (like the outbox), by hooks on pages, folders and authors.
- **Autosave does not write an entry per keystroke:** consecutive "updated" entries by the same user on the same document within 10 minutes are merged into one.
- "Last editor" in the content list and "Last updated by" on the dashboard read the latest entry. Migrated content has no entries: shown as "—" until someone edits it.

## 8. Favourites

Per user and saved in the CMS (a `favorites` field on the user: site ids and page ids), so they follow the user across browsers. Users can only change their own.

## 9. Storyblok features left out, and why

| Storyblok                          | Here                                                                         |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| Workflow stages, Assigned to me    | Needs a review workflow (design question for later); column and tab omitted  |
| Comments, My mentions              | Needs comments; omitted                                                      |
| Datasources, Apps, Labs, Tags page | No equivalent yet; omitted from the sidebar rather than shown disabled       |
| Plan, traffic, API requests        | Not applicable (self-hosted); replaced by site details                       |
| Languages ("Default")              | Sites are single-language                                                    |
| Organization, Partner portal       | Users and sites are managed by super-admins in the Payload admin for now     |
| Block schema editing               | Blocks stay in code (agreed earlier); Block library is a read-only catalogue |

## 10. Order of work (each a branch, each ends in something usable)

1. **A1 Shell and sites list:** sidebar, sites cards, search, sort, favourites, add site; new URLs with the redirect.
2. **A2 Activity log** (CMS collection, hooks, merging) **and site dashboard.**
3. **A3 Content list:** folders, search, filter, sort, create page/folder, bulk actions.
4. **A4 Editor chrome:** top bar, rails, Info and Config panels, Form view, Publish/Unpublish; then `studio.md` milestones 4–6 fill Layers, Blocks, History and locking.

Testing as for the editor: unit tests for every list's query building and every action's checks; access tests (a user sees only their sites, and only what their role allows); browser tests of the whole flow on the parity data.

---

## 11. A2 details (decided while building, 2026-12-06)

**Activity entries.** Collection `activity`, site-scoped by the multi-tenant plugin (readers see only their sites' entries). Fields: `site`, `user` (relationship, for "My last edits"), `userName` (the name at the time: editors may read only their own user record, so names of others cannot be looked up), `action`, `collection` (pages · folders · authors), `docId`, `docName`, `docPath`. `createdAt` is when it started, `updatedAt` the latest change it covers; lists sort by `updatedAt`. Nobody can create, change or delete entries through the API; hooks write them with SQL in the change's transaction.

**What becomes which action.**

| Change                                                                             | Action      |
| ---------------------------------------------------------------------------------- | ----------- |
| created                                                                            | created     |
| pages/authors: the live page now sits at a new path (published with a new slug)    | moved       |
| pages/authors: the live page became published, or a published page got new content | published   |
| pages/authors: the live page stopped being published                               | unpublished |
| pages/authors: any draft save, autosave included (also a slug typed in a draft)    | updated     |
| folders: the path changed (renamed slug, other parent)                             | moved       |
| folders: any other change                                                          | updated     |
| deleted                                                                            | deleted     |

Published/unpublished come from the same before/after comparison of the live row the outbox uses (one read, shared by both hooks). A draft's slug is not a move: the live page has not moved, and slug typing autosaves would otherwise end every merge. Moving a folder records a "moved" entry for the folder and for each subfolder; its pages are moved by SQL with it and get no entries of their own.

**Merging.** An "updated" change is merged into the document's latest entry when that entry is also "updated", by the same user, and its `updatedAt` is less than 10 minutes old: the entry's `updatedAt`, name and path move forward. Anything else (another user, a publish in between, a longer pause) starts a new entry.

**Skipped:** the legacy importer (`req.context.disableActivity`), so migrated content shows "—" as agreed. Scheduled publishing runs without a user and is recorded as "System".

**Dashboard counts** come from one CMS endpoint, `GET /api/studio/site-summary?site=<id>`, read with the user's own access (404 if they cannot read the site), except Users: members with a role on the site are counted by the server, because editors may not list other users. Blocks = block types in the studio schema.

**Until A3:** the dashboard also lists the 15 most recently changed pages, the only way into the editor before the content list exists; A3 removes it.

**Not in A2:** retention of old entries (merging keeps the table small; revisit if it grows), activity for media, redirects and site settings, links for folder and author entries (the studio opens pages only until A3/A4).

## 12. A3 details (decided while building, 2026-12-06)

**One list endpoint.** `GET /api/studio/content` answers the list in one SQL query per part (folders, pages), because the REST API cannot: a page's name, slug and folder come from its latest version (a draft may have renamed or moved it), its status compares the live row with the latest version, and "last editor" and its filter come from the activity log. The endpoint checks that the user has a role on the site (as the site summary does); every member may read every page of their site, which is the rule the REST API applies too.

**Where the list looks.** Inside a folder: its subfolders, then its pages. As soon as there is a search (2+ characters), a filter or the favourites toggle, the list covers the **whole site**, flat, each row showing its path; folders appear only for a search (by name or path). The breadcrumb then reads "Results in <site>".

**Status** (icon in the first column): _published_ (the live page is the latest version), _changed_ (published, with a newer draft), _draft_ (not on the site).

**Filters:** template, status (published · changed · draft), byline author (any of written / edited / reviewed / data-reviewed by, in the latest version), last editor (users who appear in the site's activity). **Sort:** name (default), last update (newest first), path; folders always come first and follow the same order. Pages come 50 at a time ("Load more"); folders of one folder are all listed.

**Create new.** _Page:_ name, slug, template, folder (the current one by default); created as a draft with the user's own access, then the editor opens. The slug is optional: left empty, it is made from the name, as in Payload; the dialog shows the address either way, and a slug with a space or "/", or an address already taken, is refused on the Slug field. _Folder:_ name, parent (the current one); its slug comes from the name.

**Bulk actions** run in the CMS (`POST /api/studio/content-action`), one document at a time, each in its own transaction and with the user's own access, so one refusal does not undo the others. At most 100 documents per call. The result lists every document: done, or why not. Every action asks for confirmation with the count.

| Action    | Pages                                                                                                                                                                | Folders                                                          |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Publish   | publishes the latest version (Payload builds the update on the latest version)                                                                                       | not applicable: reported                                         |
| Unpublish | takes the page off the site; its content is kept as a draft                                                                                                          | not applicable: reported                                         |
| Move      | _published, no newer draft:_ moves the live page (redirect from the old URL, as in Payload). _Draft or changed:_ moves the draft; the live page moves when published | new parent (no cycles, same site: the CMS refuses otherwise)     |
| Delete    | site-admins only (as in Payload)                                                                                                                                     | site-admins only; only empty folders (the CMS refuses otherwise) |

A plain update of a page with a newer draft would publish or unpublish that draft as a side effect; that is why Move saves a draft for such pages.

**Favourites** are the page ids on the user (§8); the star in each row toggles them, as on the sites list.

**Also in A3:** "Content" in the site sidebar; the dashboard's Pages and Folders cards open the content list; the dashboard's temporary page list (§11) is removed.

## 13. A4 details (decided while building, 2026-12-06)

**Only what works is shown** (the product owner's rule, §9). History, the avatar of others on the page, Layers, Blocks and Schedule arrive with `studio.md` milestones 4–6 and are left out until then, not shown disabled. Layers and Blocks came with milestone 4 (`studio.md` §8): the left rail now reads Form, Layers, Blocks, Content.

**Top bar:** "← <site>" (to the content list, in the page's folder), page name and path, status chip (_Published_, _Changed_ since published, _Draft_: as in the content list), save status with **Save now**, **Open** (the preview in a new tab; "View live" too when published), **Publish ▾** (Publish; Unpublish in the menu when the page is live).

**Leaving and publishing save first.** Autosave gets `flush()`: save what is pending now and say whether everything is saved. Save now, ⌘S / Ctrl+S, Publish, the back link and the Content drawer call it. If it fails (a refusal, the CMS unreachable, signed out), Publish stops and says why; leaving asks "Leave without saving?". Until now a link inside the studio could drop the last 800 ms of typing, because the browser's own warning only covers closing the tab.

**Publish / Unpublish** are `PATCH /api/pages/:id` without `draft` (`_status: published` / `draft`), with the editor's access. Payload builds the update on the latest version, so Publish publishes exactly the saved draft. Field errors (a required field empty) are shown on the fields, as autosave's are. Unpublish asks first. The status chip follows the live row: the editor page loads it next to the draft, and any later save makes a published page _Changed_.

**Left rail:** **Form** (fields full width without the preview; again to go back), **Content** (a drawer: the site's recently changed pages, and search, to jump to another page), and **Shortcuts** (Escape: select the parent; ⌘S: save now).

**Preview toolbar:** Desktop · Tablet · Mobile · Full screen (preview only, rails and panel hidden; Escape or the button leaves it), and the page's public address.

**Right rail:** **Edit**: the fields panel; at page level the content fields only, titled with the template ("Legal page"); a selected block keeps its name. **Info**: id, address, template, status, created, last update and who made it (activity log), first and last published. **Config**: the page settings Payload shows in its sidebar (template, folder, slug, source, publishing dates), always the page's, whatever is selected.

## 14. Assets (built 2026-12-07)

The site's media library at `/admin/studio/sites/<slug>/assets`, in the sidebar after Content; the dashboard's Assets card opens it.

- **Grid**, newest first, 48 at a time with Load more. Each card shows the thumbnail (or "PDF"), the file name and the alt text; legacy files without alt text say so in amber.
- **Search** by file name, alt text or title, and a **type filter** (all, images, PDFs), both in the address like the content list.
- **Upload:** the Upload button, or a file dropped anywhere on the page, opens a form with the file and its alt text (required). It goes straight to Payload's `POST /api/media`, with the same checks as the editor's upload (types, 10 MB, no SVG).
- **Details** (click a file): preview, type, size, dimensions, upload date, the address with Copy, and the alt text and title, which can be changed and saved.
- **Not here:** replacing a file, its focal point and deleting it stay in Payload's form, linked from the details. Deleting removes the file from every page that uses it, and the studio cannot show where a file is used yet.
- **Access:** members of the site only (the list checks the site role; Payload's access checks every read and save).

## 15. Block library (built 2026-12-07)

A read-only catalogue at `/admin/studio/sites/<slug>/blocks`, in the sidebar after Content; the dashboard's Blocks card opens it. Blocks stay in code (§9).

- **Table** of every block: name and slug, where it can be added, its number of fields, and how many of the site's pages use it. Search by name, filter (all, used, not used) and sort (name, most used), all in the browser: the list is small.
- **Where it can be added** comes from the schema: every blocks field and every rich-text field naming the block, as a path ("Page Section › Inner Section", "Tabs › Items › Content (rich text)").
- **Usage** counts the site's pages (latest drafts) whose content has the block anywhere: in block lists or inside rich text. One read of the site's pages per visit (about 100 pages here).
- **Details** (click a block): where it can be added, its fields (required ones marked) and the pages that use it, each opening in the editor.
- **Not here:** thumbnails (open question §11 in studio.md) and editing block definitions.

## 16. Duplicate (built 2026-12-09)

User decisions: one item at a time; a folder copies with everything inside; copies are always drafts.

- **Where:** the selection bar's **Duplicate…**, enabled with exactly one page or folder selected. Not for the home page (a site has one) or authors; with several selected it is greyed out and says why.
- **Dialog** (like Storyblok's): Name, Slug and Target folder. It starts with the same name, the slug plus `-copy`, and the folder the original is in, so the first suggestion is a free address. A taken address is shown on the Slug field. Storyblok's "alternative version" option is left out: there are no alternative versions here.
- **A page copy** is Payload's duplicate of the latest version (unpublished changes included), saved as a draft (`_status` forced, so a published original never makes a live copy). Field `beforeDuplicate` hooks reset what a copy must not keep: path, legacy ID, source, first and last publish dates, and the last editorial update (the copy shows its own save date until it is reviewed). Blocks get fresh row ids.
- **A folder copy** makes the folder under the new name and slug, then its subfolders (parents first) and every page in them, keeping their names and slugs: the new folder's path keeps the addresses apart. A folder cannot go into itself or a folder inside it (also greyed out in the picker). At most 300 pages per copy; bigger folders are copied subfolder by subfolder.
- **Access and failures:** everything runs with the editor's own access, one document at a time (each its own transaction, like the other bulk actions). The folder itself must be made, or nothing is copied and the dialog says why; after that, a page or subfolder that fails is listed by name in the result, and the rest is kept.
- **References** inside copied pages (related articles, links) still point at the originals.
- Code: `studio/lib/duplicate.ts` (tested in `studio/duplicate.int.test.ts`), the `duplicateItem` action, `DuplicateDialog`.

## 17. Page templates (built 2026-12-09)

Goal: faster page publishing, so new pages stop starting empty. This is step A1 of the editor speed plan: A1 page templates, A2 copy/paste blocks between pages, A3 saved sections (copies, not linked), then B shared Layout & Style presets.

- **Marking a template:** any page (not the home page) has **Use as a template** in its Config tab (`isTemplate`, a sidebar checkbox). A template is an ordinary page: it can be live or never published. A "Templates" folder that is never published keeps them out of the way.
- **Using one:** Create new → Page has **Start from**: _Blank page_, or the site's templates of the chosen content type (by name, with their address). Changing the content type goes back to Blank, because content fields differ between types. _Start with AI_ is offered only for a blank page.
- **The new page** is Payload's duplicate of the template's latest version (unpublished changes included), saved as a draft under the typed name, in the chosen folder. Its slug is the one typed in New page, else made from the name, as for a blank page. The same `beforeDuplicate` hooks as Duplicate (§16) reset the path, publish dates and so on, and `isTemplate` resets too, so neither a page made from a template nor a duplicate of one is a template.
- **Checks:** the template must still be marked, on the same site, and of the same content type; otherwise the dialog says so on Start from. A taken address shows like any other. Everything runs with the editor's own access.
- Code: `createFromTemplate` in `studio/lib/duplicate.ts` (tested in `studio/templates.int.test.ts`), `createPage({ from })`, the Start from field in `CreateDialogs.tsx`, and the list loaded in `views/ContentPage.tsx` (at most 500 per site). Migration `20261208_203421_page_templates`.

## 18. Copy and paste blocks (built 2026-12-09)

Step A2 of the editor speed plan (§17): reuse a block from any page without rebuilding it.

- **Copy:** "Copy" (⌘C) in a block's ⋯ menu: in the fields panel, in Layers, and on blocks inside rich text. ⌘C also works on a focused block row. A notice confirms it.
- **Paste:** "Paste after" (⌘V) in the same menus of blocks lists, and **Paste <block>** at the top of the Add-a-block picker (from +, Add block or the Blocks rail), so it goes exactly where + was. The pasted block is selected, and Undo is offered.
- **The clipboard** holds one block, in the browser (localStorage, `adstia-studio:block-clipboard`). It works across pages, tabs and reloads, and the picker updates when another tab copies.
- **The pasted block** is a full copy with fresh row ids throughout (nested lists and blocks in text), so it is independent of the original.
- **Where it may go:** only where its type is allowed and the list is not full, and only on a page of the site it was copied from (media and links belong to a site). Otherwise Paste after is greyed out and its tooltip says why, the picker's Paste button says why, and ⌘V shows the reason.
- **Not in this step:** pasting into rich text (the text field's picker inserts at its cursor and does not offer Paste), and ⌘C or ⌘V while focus is in the preview frame (cross-origin). Copying a block out of rich text works.
- Code: `studio/lib/clipboard.ts` (tested in `test/studio/unit/clipboard.test.ts`), `copy`, `paste`, `pasteProblem` and `text.copy` in `useListActions`, the menu entries in `lists/rows.tsx`, and the Paste button in `BlockPicker`.

## 19. Saved sections, and copying Section groups (built 2026-12-09)

Step A3 of the editor speed plan (§17). User decisions:

- A "complete section" is a **Section group** (a Content sections row: background, padding and every block inside).
- Both blocks and Section groups can be saved.
- Saved sections are managed on the Block library page.
- They are shared with the whole site team, per site.
- Inserting one always places an independent copy, never a link.

### 19.1 Copy and paste rows (extends §18)

- **Copy and Paste after** now work on every list row, not only blocks: a Section group, and also a FAQ item, a highlight or a card. Same menus and keys (⌘C / ⌘V on a focused row).
- **Matching:** a copied row pastes into a list of the same shape: the same field names and types, worked out from the schema (`listShape`). A Section group therefore pastes into Content sections on any page of the site, and a FAQ item into any FAQ block.
- **The clipboard** (localStorage) still holds one thing: a block or a row. Its entry is version 2 and says which; a version 1 entry, from §18, still reads as a block.

### 19.2 Saved sections

- **Collection `saved-sections`** (per site via the multi-tenant plugin, hidden in Payload's admin):
  - `name`;
  - `kind`: block or row;
  - for a block: `blockType`; for a row: `listShape` and `listLabel` (e.g. "Section group");
  - `data` (JSON: the block or row as saved);
  - `summary` (e.g. "Section group · 6 blocks");
  - `savedBy` (set from the signed-in user).
- **Access:** site members read; editors and site-admins create and rename; delete is for site-admins, or for the person who saved it. A section's data is limited to 1 MB.
- **Save:** "Save as section…" in the ⋯ menu of a block (in lists and in rich text), and of a top-level page row such as a Section group or an About section. A dialog asks for a name, starting from the block or row's label and summary.
- **Insert a block:** the Add-a-block picker lists **Saved sections** above the block groups, only those whose block type the list accepts, and search matches their names. Picking one inserts a copy with fresh ids at the picker's place. The picker loads the site's list each time it opens.
- **Insert a Section group (or another row):** "+" / Add on a list of rows still adds a blank row at once, unless there is something to choose. When a copied row or a saved section matches the list, it opens a chooser: _Blank <row>_, _Paste <row>_, and the matching saved sections.
- **Not here:** inserting saved blocks into rich text (the text picker makes new blocks at the cursor), and linked or synced sections.
- **Stale entries:** a saved block whose type was removed from the code, or a saved row whose list changed shape, shows as "can no longer be inserted" in the Block library and is not offered in the editor.

### 19.3 Block library: Saved sections tab

- **Tabs** at the top: _Blocks_ and _Saved sections (n)_.
- **Table:** name, what it is (a block's label, or "Section group"), contents (the blocks inside, counted by type), saved by, and last change. Search by name.
- **Details** on click:
  - The contents, and where it can be inserted.
  - **Rename** inline.
  - **Delete** after a confirmation, greyed out with the reason when the user may not delete it.

## 20. Rich-text tools (T1 built 2026-12-09)

Goal: the text toolbar covers what editors reach for in Storyblok, without crowding it. The common tools stay in view and the rest go under **More**. Later steps: T2 alignment, T3 anchor links, T4 tables, T5 the bar on the selected block in the preview, and the clipboard bar.

### 20.1 Toolbar

- **In view (2026-12-15: every tool is shown, no More menu).** Groups wrap to the next row together, and the bar stays at the top while the text scrolls:
  1. Style menu (Paragraph, Heading 1–6, each with its icon; Quote has its own button) and **AI** (Write, Rewrite, Shorten, Expand, Fix grammar, Change tone). AI works on the selected words, or on the cursor's whole block when nothing is selected; the answer replaces that text and can be undone.
  2. Bulleted list, numbered list, quote, horizontal line, link (⌘K), full screen.
  3. Link to a section of this page (anchor), image, emoji, **+ Block**, and the four alignments.
  4. Bold, italic, strikethrough, underline, superscript, subscript, inline code, highlight, text colour, text size, clear formatting.
  5. Undo, redo.
  6. Copy, cut, paste (with formatting), paste as plain text (⌘⇧V), **Import and export** (import a Markdown, .html or .txt file after the cursor's block; export the text as Markdown, HTML or plain text), table, **format painter** (copies the look at the cursor to the next words selected; Esc stops it).
- **Text colour:** the brand palette (Brand blue #077DFF, Navy #09306A, Dark blue #0660C4, Green #0D944B, Dark green #044120, Grey #4F4F4F, Red #C01818) and _No colour_. There is no free colour picker, so pages stay on-brand. It is stored as `color` in the text style, which the website already renders.
- **Clear formatting** removes the text formats and colour from the selection; headings, lists and links stay.
- **Full screen** opens the text in a large overlay for long copy. Esc or the button closes it.
- **Word count** shows under the text.

### 20.2 Menus over panels

The ⋯ menus on rows and on blocks in rich text, and the toolbar popovers, open in a floating layer at the end of the page (`components/shell/Floating.tsx`). Before this, the edge of a scrolling panel cut them off. The layer carries the studio root's classes, because the studio's styles apply only inside `.studio`. A menu is placed fixed by its button, kept on screen (it flips above the button when there is no room below), and follows the button when a panel scrolls.

### 20.3 Left out

Emoji, cut/copy/paste buttons (the keyboard does this), and a format painter.

## 21. Text alignment (T2 built 2026-12-09)

- **Toolbar:** an **Alignment** button after Text colour. Its icon shows the alignment at the cursor, and its menu offers Align left (⌘⇧L), Align centre (⌘⇧E), Align right (⌘⇧R) and Justify (⌘⇧J).
- **What it aligns:** every paragraph, heading, list item and quote the selection touches. A list is aligned item by item; the list itself keeps no alignment.
- **Stored as** Lexical's element `format` (`center`, `right`, `justify`). Left is the default and is stored as no format.
- **Website** (`RichText.tsx`): centre, right and justify render as `style="text-align:…"` on the `p`, `h1`–`h6`, `li` or `blockquote`, and `end` renders as right. Left, or no format, renders no style, so text inside a centred section still follows the section. The few imported nodes with `format: "left"` therefore render as before.

## 22. Anchor links (T3 built 2026-12-09)

Sections already have anchors: the **Anchor** field of Content Section blocks becomes the section's `id`, and the table of contents links to it. T3 lets rich-text links jump to them.

- **Link form** (⌘K): _A page of the site_, _A section of this page_, _An address (URL)_.
  - **A page of the site** has an optional **Section** field, stored as `fields.anchor` (a new field on Payload's link, with no migration because rich text is JSON). The website writes `/path#anchor`.
  - **A section of this page** is stored as an address `#anchor`, which the website already rendered. It never opens in a new tab.
  - **Suggestions:** the Section field lists the anchors of the target page, labelled by each section's first heading. They come from `anchorsIn` (`lib/anchors.ts`): this page's from the editor, another page's from its latest draft (`pageAnchors` in `editor-actions.ts`).
  - **Checks:** an anchor has letters, digits, `-`, `_`, `.` or `:`, with no spaces, and a leading `#` is dropped. An anchor the page doesn't have yet is allowed, with a warning.
- **Link bar** under the toolbar shows "Page › #anchor".
- **Not here:** anchors on headings inside rich text. Sections are the targets, as the table of contents already uses them.

### 22.1 Toolbar icons

Undo, redo, full screen, link and the two lists are line icons from `shell/icons.tsx` (18 px) instead of text characters. Toolbar buttons are 32 px, greyed-out buttons use slate-400, and menu shortcuts are easier to read.

## 23. Tables in rich text (T4 built 2026-12-09)

- **Insert:** the **Table** tool asks for rows (1–30, default 3), columns (1–8, default 3) and a header row (on). The table goes after the cursor's words, the cursor lands in its first cell, and a paragraph follows it.
- **Table bar:** while the cursor is in a table, a bar under the toolbar shows "row 2 of 4, column 1 of 3" and offers:
  - - Row above / below, + Column left / right;
  - Header row and Header column (toggles);
  - Delete row, Delete column, Delete table. Deleting the last row or column deletes the table.
- **Typing:** Tab and Shift+Tab move between cells (Lexical's table plugin). Undo covers every table change.
- **In a cell:** text, formats, colours, links and lists. Not blocks, images or nested tables: + Block, Image… and Table… are greyed out there. No merged cells or cell colours.
- **Stored as** Lexical's table nodes (`table`, `tablerow`, `tablecell` with `headerState`: 1 header row, 2 header column, 3 both). Payload's `EXPERIMENTAL_TableFeature` is on in every rich-text field, so Payload knows and validates these nodes. No migration, because rich text is JSON. The CMS now depends on `@lexical/table` 0.50.0 directly, the version Payload uses.
- **Website** (`RichText.tsx`): styled like the Simple Table block, in a bordered, rounded box that scrolls sideways on small screens. A first row of header cells becomes `<thead>`, and a header column becomes `<th scope="row">`.

## 24. Bar on the selected block, and the clipboard bar (T5 built 2026-12-09)

### 24.1 Bar on the selected block (preview)

- **Where:** the selected block in the preview carries a bar in place of its name: **‹** (select the parent; its tooltip names it), the block's name, **✨ AI** (the AI chat for that block, studio-ai.md §9; shown when AI is on), **↑ ↓** (move), **duplicate**, and **⋯** with Copy, Paste after, Save as section… and Delete. The bar sits above the block, or inside its top when there is no room. It stays at the top of the window while a tall block scrolls under it, and hides when the block is out of view. The menu opens above the bar when there is no room below.
- **Same rules as the row's ⋯ menu:** `blockTools()` (`lib/blockTools.ts`) works out what is offered for the selected path. A greyed-out button gives its reason in a tooltip ("Already first", "Nothing copied yet.", "At most 4 rows").
  - **List rows** (blocks, Section groups) get all of it. Save is offered for blocks and rows of top-level lists, as in §19.2.
  - **Blocks in rich text** move among the text and have no Paste, since blocks are pasted into lists.
  - **Other areas** (hero, SEO group) get only the parent button.
- **Protocol** (`@adstia/sdk`, `studio.ts`): the studio sends `{ type: 'tools', tools }` after each selection and whenever what is possible changes (page, clipboard). The preview sends `{ type: 'action', path, action }`. Both are checked when parsed. The studio runs an action only if its own current tools for that path allow it, through the same list actions as the row menus, so Undo, notices and selection behave as there.

### 24.2 Clipboard bar (studio)

- When something is copied, a strip above the preview shows "Copied: Carrier Cards · from <page>" with **Paste after <selected block>** (greyed out with the reason when it does not fit there) and **Clear**.
- It follows the clipboard in this tab and others (`useSyncExternalStore` on the localStorage entry). Clear empties it (`clearCopied`).

## 25. Layout section on list blocks (B1 built 2026-12-09)

- **What:** blocks that show a list of cards get a **Layout** section (collapsible) with three choices side by side. The field list is in `fields/layout.ts` (`listLayout()`), and the options are in `@adstia/blocks` (`LIST_COLUMNS`, `LIST_GAPS`, `LIST_ALIGNS`).
  - **Columns:** Auto (fit to space), 1–4. A number is the most per row on wide screens. Tablets show at most 2, phones show 1. Auto fits as many items of about 18rem as there is room for.
  - **Gap:** Small / Medium / Large (0.75 / 1.5 / 2.5rem). Empty means medium.
  - **Align:** Left / Centre / Right. This is where a row that is not full sits. It is separate from **Text align**.
- **Blocks:** Cards, Carrier Cards and Small Carrier Card Grid. Illustrated Card is unchanged.
- **No data moves:** the section is an unnamed collapsible, so `cardGrid` keeps its path. The migration `20261209_154447_list_layout` only adds columns: `gap` and `items_align` on carrier cards, and those plus `card_grid` on the small grid, with their `_v` tables. Cards lives in rich text (JSON), so it needs no columns.
- **Existing pages look the same:** the website (`components/bloks/listLayout.ts`) keeps the old classes until an editor sets a gap or an align, or picks a column value the block did not have before (`keepsOldLayout`). The new layout is a wrapping flex row:
  - the gap is set with a CSS variable;
  - numbered columns get widths from `--cols-md` / `--cols-lg`;
  - Auto uses `flex: 1 1 18rem` (or `0 1 18rem` when aligned, so the alignment shows).

## 26. Style section on every block (B2 built 2026-12-09)

- **What:** every block ends with a **Style** group (`fields/style.ts`, added to all blocks in `blocks/index.ts` with `withStyle`). The options are in `@adstia/blocks` (`BLOCK_SPACES`, `BLOCK_HIDE_ON`).
  - **Space above / Space below:** No space / Small / Medium / Large (0 / 1 / 2 / 4rem). This sets the block's own top or bottom margin, so No space removes a margin the block had.
  - **Hide on:** Phones (narrower than 768px) or Tablets and desktops (768px and wider).
  - **Anchor id:** the id that links jump to. It is listed in "A section of this page" links (§22). Content Sections keep their own Anchor field and get no second one.
- **Data:** a named group, `style`, so its names cannot clash with a block's fields. The migration `20261209_155514_block_style` only adds columns (`style_space_above`, `style_space_below`, `style_hide_on`, `style_anchor`) to each block's tables and their `_v` tables. Blocks inside rich text store it in their JSON.
- **Website:** `BlockRenderer` wraps a block in a `div` only when something is set (`components/blocks/blockStyle.ts`). The div carries the id and the classes: `[&>*:first-child]:mt-*!`, `[&>*:last-child]:mb-*!`, `max-md:hidden` / `md:hidden`. Blocks with no style render exactly as before.
- **Studio:** shown in the block's "Layout & style" section (§27). A block hidden on phones is also hidden in the Mobile preview; select it from Layers.

## 27. "Layout & style" section in the studio (B3 built 2026-12-09)

- **One section:** a block's Layout fields (§25) and Style fields (§26) are drawn together at the end of its fields, in one **Layout & style** section with the headings Layout and Style. It starts closed. Its header says what is set, e.g. "Columns Auto · Gap Large · Hide on Phones · #compare", or "Default" when nothing is.
- **Button groups:** short choices are a row of buttons instead of a dropdown. The first button, dashed, clears the choice so the block looks as it always did: "Default", or "Never" for Hide on. The arrow keys move between choices, as in any radio group. Help text says "Default: …" to match.
- **How fields opt in:** Payload's `custom.studio` carries the hints, and the studio schema passes them on:
  - `section: 'layoutStyle'` on the Layout collapsible and the Style group;
  - `appearance: 'buttons'`, plus an optional `emptyLabel`, on a select.

  Payload's own form (Edit as form) ignores them and keeps its dropdowns. The column choices are labelled Auto, 1, 2, 3, 4. Code: `lib/layoutStyle.ts` (parts and header summary), `ButtonsEditor` in `fields.tsx`, `LayoutStyleSection` in `FieldsPanel.tsx`.

- **No data changes:** no migration.

## 28. Page Section layout and fields the site ignored (B4 built 2026-12-09)

- **Page Section inner blocks:** a Page Section has the Layout section (§25: Columns, Gap, Align) for its inner blocks, shown in its "Layout & style" (§27). Empty keeps the old look, one per row (`flex-col`). Once something is set, the inner blocks sit in the same wrapping row as list blocks, so two can sit side by side. The site's code is `PageSectionBlock` and `PageSectionView` (`inner`).
- **Tabs default tab:** the site now opens the chosen tab (1 is the first; a number past the last tab opens the first). Storyblok never read this field, and all imported Tabs held 2, 3 or 4. So that pages keep opening their first tab (user decision 2026-12-09):
  - the migration clears it in block tables and in Tabs inside rich text, for pages, versions and saved sections;
  - the importer no longer reads it.
- **Hidden from editors, data kept:** fields the site never reads are hidden with `admin.hidden`, so editors no longer change them for nothing:
  - the Table's `highlightEven` (rows are always striped), `variation` and "Comparison columns & rows" (3 imported tables hold some; the site never showed them);
  - the page `layout` (one option, `fixed-width`).
- **Migration** `20261209_161851_page_section_layout`: adds `card_grid`, `gap` and `items_align` to Page Sections (and `_v`), then clears the imported default tabs. down() only removes the columns; the cleared values are not restored.

## 29. Rename (built 2026-12-10)

- **Where:** the selection bar's **Rename…**, next to Duplicate…, enabled with exactly one page or folder selected. Not for the home page (always at `/`) or authors; with several selected it is greyed out and says why.
- **Dialog:** Name and Slug. The slug stays as it is unless it is edited or **Update the slug from the name** is ticked, so a live address never changes by accident; left empty, it is made from the name. When the slug changes, the dialog shows the old and new address, and warns when something live moves: a published page leaves a redirect; a folder takes everything inside it along.
- **A page** is renamed like Move moves it: a live page without newer changes is renamed on the site at once (the `redirectOnMove` hook adds the redirect); a page with a newer draft is renamed in that draft only ("Renamed in the draft: the live page changes when it is published"), so a rename never publishes someone's draft. A page someone else has open is refused (its lock), with no lock taken by the rename itself.
- **A folder** is saved with its new name and slug; `moveFolderContents` moves its subfolders and pages and adds redirects for published ones. Each saved version of a page now keeps its own slug when its folder moves (before, every version got the live row's path, which could drop a newer draft's slug).
- A taken address is refused on the Slug field. Access is the editor's own: anyone who may edit the page or folder may rename it.
- Code: `studio/lib/rename.ts` (tested in `studio/rename.int.test.ts`), the `renameItem` action, `RenameDialog`.

## 30. Paste a document (built 2026-12-16)

A writer's Google Doc or Word file becomes Content Sections in one step, instead of being rebuilt block by block.

- **Where:** "Paste a document" in Add block, wherever the list (or, inside a block, the page's own list around it) takes Content Sections: Page sections, an Article body's Section group. A dialog takes a paste (⌘V) or a Word file (.docx), shows what it makes ("4 Content Sections · 1 table · 1 image", the section headings, the title) and changes nothing until **Insert**. One Undo takes it all out.
- **Split into sections:** after a paste brings a Content Section's text to two or more H2s, a bar under the text offers to make each H2 its own Content Section (Undo offered). Only a paste offers it: texts with several H2s on purpose are left alone.
- **Sections:** each H2 starts one; text before the first H2 is an intro section. Sections under an H2 are ticked *Include in table of contents*.
- **Title and headings:** a Word file's Title, else a document's one H1, is its title: it fills the page's Hero heading when that is empty, else is left out. When the H1s are the sections (several of them, or under a Title, as Word's Heading 1 mostly is), every heading goes one level down: the page has its own H1, and the table of contents lists sections by their H2. Otherwise headings keep their level, as in any paste.
- **Text:** what any paste keeps (links, with Google's redirects unwrapped and unsafe addresses dropped; bold, italic, underline; lists; quotes; tables), the site's formats only. Word's pasted list paragraphs (`mso-list`) become real lists. A table without a header gets its first row as header. Blank lines go.
- **Images:** a .docx file's images and a Google Doc's (when the browser can download them) are uploaded to the site's media library, named and described by their alt text (the document's, else the section heading; editable in the dialog). Images Word puts on the clipboard are its own local files and cannot be read: the dialog says so (choose the .docx file instead).
- **Code:** `studio/lib/richtext/document.ts` (`importDocument`, `splitValue`, `withImages`; .docx read by mammoth, loaded only when a file is chosen), `PasteDocument` dialog, `placeRows` / `splitText` list actions, `SplitOffer` in the text field. Tests: `test/studio/unit/document.test.ts` (Google Docs and Word HTML, a real .docx in `test/studio/fixtures`).

## 31. FAQ questions as H3s (built 2026-12-17)

Every FAQ on the site has its questions as H3s under the section's H2, however it was made: an FAQ block typed in the editor, a pasted document or .docx, or AI.

- **Website:** `FaqView` wraps each question's button in an `<h3>` (the accordion pattern). It looks as before: the site's heading rules (font, margin) are overridden on it. The FAQPage structured data is unchanged.
- **Paste a document / .docx (§30):** a section whose H2 starts "FAQ", "FAQs", "Frequently asked questions" or "Common questions", followed by questions, becomes the H2, any intro, then one FAQ block. A question is an H3 or H4, or a bold line ending in "?"; its answer is the paragraphs, lists and quotes up to the next question. Left as text when it does not fit: fewer than two questions, a question with no answer, or a table, image or block in an answer. The dialog's summary says "· FAQ with N questions".
- **Typing:** a Content Section whose text is such an FAQ (H2 first) shows a bar under the text: "Make an FAQ block (N questions)", with Undo; ✕ hides it until the number of questions changes.
- **AI:** AI FAQs are already FAQ blocks.
- **Code:** `faqOf` / `faqValue` in `studio/lib/richtext/document.ts`, `faqText` list action, `FaqOffer` in the text field, `FaqView` on the site. Tests: `document.test.ts` (FAQ section), `frontend/web/test/unit/faq.test.tsx`.

## 32. Page check before publishing (built 2026-12-17)

Publish checks the page first. If anything is worth fixing, a list opens instead of publishing; each line says what and where, and **Go to** selects its block (or opens its tab, such as SEO) and focuses the field. **Publish anyway** publishes; **Fix first** closes the list. It never blocks: publishing stays the editor's decision, and a check that cannot run lets the publish go ahead. **Check page…** in the Publish menu shows the whole list at any time (tips included), from the latest saved changes. Pages and authors only; bulk publish and scheduled publishing do not check.

Three levels: **To fix** (broken on the live page), **Worth a look** (hurts search or readers), **Tips** (folded before publishing; shown by Check page). What it checks, on what the editor shows (hidden fields and fields whose show rule is off are skipped):

| Group | To fix | Worth a look | Tip |
|---|---|---|---|
| SEO | | title over ~60 characters (the name when there is no SEO title); description missing or over ~160; same title or description as another live page of the site; "Hide from search engines" on | no SEO title; short title or description; no share image |
| Structured data | | an article (its structured data, as the site works it out: the page's own, its type's, its template's) with neither a share image nor a Hero image; a second FAQ on the page (two FAQPage lists: an error in Google) | an article with no author; a site with no organization name in Site settings (no **Go to**: it is not on the page) |
| Headings | an H1 in the text (the Hero heading is the page's H1); a Hero with no heading | an empty heading; a skipped level (H2 → H4) | a section ticked for the table of contents with no H2 (the site leaves it out) |
| Images | an image deleted from Assets | no alt text, where the site shows the media's alt (images in text, a Hero's image); logos and icons take theirs from the block | |
| Links | an empty address; a not-allowed one (javascript:…); "www.…" without https://; a link to a site path with no page or redirect; a link to a deleted page; a Button with text and nowhere to go | a link to an unpublished page or author; `#` alone; http:// | |
| Content | an empty Content Section; an FAQ with no questions, an empty question or one without an answer; placeholder text ("Lorem ipsum", TODO, TBD, "[insert …]") | | |

A link with only an anchor (a jump within the page) counts as set. An image or page the editor cannot read (another site's) is left unchecked, not reported as gone. Link fields: only those the site renders are checked (`SITE_LINKS`: a Button's, an Insurance calculator's call to action, breadcrumbs); a carrier card's "Button URL" and a table row's "Link" are not used by the site. Outside websites are not fetched (no slow or flaky checks); links inside the site are looked up.

- **How:** `scanPage` (pure) walks the page by the form schema and lists what must be looked up; the server (`checkFacts`, as the editor) looks up media alt text, linked pages' live state, site paths (published pages and authors, redirects), duplicate titles, the page's structured data kind and the site's live organization name; `pageChecks` adds those and says where each is (`resolveSelection` crumbs plus the block's summary). About 25 ms a page on the dev data.
- **Code:** `studio/lib/checklist.ts`, `studio/lib/checkFacts.ts`, `pageChecks` in `studio/lib/local.ts`, the `pageChecklist` action, `ChecklistDialog`, `revealField` (panel) with the tabs' reveal listener. Tests: `test/studio/unit/checklist.test.ts`, `src/studio/checklist.int.test.ts` (real schema and database).

## 33. Page structured data and head code (built 2026-12-21)

- **Where:** SEO tab → "Structured data & code (advanced)", collapsed.
- **Extra JSON-LD:** every editor. Plain JSON or `<script type="application/ld+json">` blocks; invalid JSON, other tags or items without `@type` are refused on save. Added to the page's own structured data.
- **Page head code:** site admins only. Editors see it read-only with "Only site admins can change this." (`lockAdminOnly`, from the schema's `adminOnly`); the server ignores their value either way (`siteAdminField`).
- Both are code fields (monospace, no spell check, no AI ✨).
- **Site-wide** code stays in Site settings → Head → Custom head code; the Organization in Site settings → Organization.


## 34. Folder root pages (built 2026-12-22)

- A folder's own address (/car-insurance/types) gets a page: Archive type, a Hero with breadcrumbs, and an Article archive with **"Only articles inside this page's address"** ticked (`onlyUnder`). It lists the published articles under that address, subfolders included (`isUnder` in `lib/content/listings.ts`), so new articles appear by themselves.
- The archive list has no page links yet, so root pages use 50 per page (the most) and show the whole folder at once. /archive itself still shows only its first page; page links are a follow-up.
- A folder with nothing published gets its root page as a draft (an empty list is a thin page).
