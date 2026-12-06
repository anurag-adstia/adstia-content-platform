# Studio: the admin flow (sites, dashboard, content list, editor chrome)

Status: **agreed** on 2026-12-06. The product owner chose: add the activity log (§7); leave out Storyblok features with no equivalent rather than show them disabled (§9); keep autosave with a "Save now" button (§6); build this admin flow before the remaining editor milestones (§10).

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

- Title = site name, **Create new** (Page: name, template, folder → opens the editor; Folder: name, parent).
- **Search** (at least 2 characters; name, slug and path), **Filter** (template, status, author, last editor), **Sort** (default = folders first then name; last update; name), **Favorites** toggle.
- **Folders:** a folder row opens it; a breadcrumb shows where you are; "Up" returns.
- Table columns: checkbox · status icon (published / draft / changed since published; folders get a folder icon) · **Name** with slug under it · **Template** (Storyblok's "Content type") · **Last update** · **Last editor** initials (Storyblok's "Author" column shows who last changed the page; the page's byline authors are a different thing) · star.
- **Bulk actions** for checked rows: Publish, Unpublish, Move to folder, Delete (with confirmation and a count). Each runs with the user's own access; rows the user may not change are reported, not silently skipped.
- 50 rows per page with "Load more"; the URL keeps search, filters and sort.

## 6. Page editor chrome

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
