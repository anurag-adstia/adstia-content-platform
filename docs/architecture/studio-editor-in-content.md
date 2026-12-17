# Studio: editing a page inside Content

Status: **agreed** (2026-12-07; decisions in §6). Steps 1–4 built 2026-12-07. It revises the editor's place in the flow from [studio-admin.md](studio-admin.md) §1 and §6. What the editor does inside the page ([studio.md](studio.md)) does not change.

## 1. The problem

In Storyblok, editing a story is part of **Content**. You open a story from the list, and the dark sidebar stays on screen (as icons) with Content highlighted. The top bar shows where the story lives ("Content / Car Insurance / Discounts"). Closing the story puts you back in that folder.

The studio opens the editor as a separate full-screen app:

- the site's sidebar disappears;
- the address is `/admin/studio/sites/<site>/pages/<id>`, outside `…/content`;
- the only way back is "← Affordable Plans" in the top bar, which goes to the page's folder.

Editors lose their place: they are no longer "in Content", and the folder path is not shown.

## 2. Storyblok's model, compared with the studio

| Storyblok                                                                                                                                                                                           | Studio today                                                                         | Gap                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------ |
| A space is a site                                                                                                                                                                                   | A site                                                                               | —                              |
| Everything is a story: page, folder, or another entry such as an author                                                                                                                             | Pages and folders are in Content; authors are a separate collection, only in Payload | Authors (§4.2)                 |
| full_slug = folder slug + story slug                                                                                                                                                                | `path` = folder path + slug                                                          | —                              |
| Root content type (Insurance page, Legal page…) with nested bloks                                                                                                                                   | Template with nested blocks; fields defined in code                                  | Naming only: "Template" (§4.1) |
| Draft and published copies                                                                                                                                                                          | Payload draft and published versions                                                 | —                              |
| Spaces: cards with name, members, last change, active                                                                                                                                               | Cards with name, last change, active                                                 | Member count (§4.3)            |
| Sidebar: Dashboard, Content, Block library, Assets, Settings                                                                                                                                        | Same, except Settings                                                                | Settings (already planned)     |
| Content: create, folders, breadcrumb and Up, search, filter, sort, status, favourites, bulk actions                                                                                                 | All of these                                                                         | —                              |
| **Opening a story stays in Content**                                                                                                                                                                | **The editor is a separate full-screen screen**                                      | **This design (§3)**           |
| Editor: preview, form panel with breadcrumb, Form / Layers / Blocks rail, hover outline, "+" between bloks, drag in the tree, duplicate and delete, links do not navigate, accordions and tabs work | All of these                                                                         | —                              |
| Save, Publish, Unpublish, Schedule, History and restore                                                                                                                                             | Autosave (and Save now), the rest the same                                           | —                              |
| The preview re-renders the story JSON in the browser, before a save                                                                                                                                 | The draft autosaves, then the preview reloads it (blocks render on the server)       | Kept on purpose (§4.4)         |

## 3. The change: the editor lives in Content

### 3.1 Address

The editor's address moves under Content, so the browser's address, the sidebar and the back button all say "Content". Options:

- **A. `…/sites/<site>/content/<folder path>/~/<page id>`** (recommended). The folder path keeps the page's place in the address, as Storyblok's breadcrumb does. The id keeps the link working when the page is renamed. If the page has since moved to another folder, the editor redirects to the right folder. `~` cannot be a folder slug, so the address is never ambiguous.
- **B. `…/sites/<site>/content/pages/<id>`**: shorter, but it does not show the folder. A folder slugged `pages` would need a special case.

The current addresses (`…/pages/<id>` and `/admin/studio/pages/<id>`) redirect to the new one, so saved links and Payload's page redirect keep working.

### 3.2 Layout

```
┌──┬──────────────────────────────────────────────────────────────────────────────┐
│A │ Content / Car Insurance / Discounts   ● Draft     Save now  Edit as form  Publish ▾ │
│  ├────┬──────────────────────────────────────────────────┬───────────────┬────┤
│▣ │Form│  Desktop Tablet Mobile          address           │ Page › Card 2 │Edit│
│▤●│Lay.│                                                    │               │Info│
│▥ │Blk.│        preview of the draft (iframe)               │  fields of    │Hist│
│▦ │    │                                                    │  the selected │Conf│
│⚙ │    │                                                    │  block        │    │
│PA│Keys│                                                    │               │    │
└──┴────┴──────────────────────────────────────────────────┴───────────────┴────┘
 ↑ the site's sidebar, as icons, Content highlighted
```

- **The site's sidebar stays**, collapsed to icons, with **Content** highlighted. Hovering it shows the names; its expand button opens it over the editor, without pushing the preview. Dashboard, Block library and Assets are one click away, with the usual save-first check before leaving.
- **The top bar starts with the breadcrumb**: "Content / <folder> / … / <page name>". Each part opens that folder in the list. The page name is the last part, with its status chip. The "← Affordable Plans" link goes.
- **Close (×)** at the end of the breadcrumb returns to the list the page was opened from, with that list's search, filter and sort (remembered for the browser tab). Opened directly, it returns to the page's folder.
- **Everything else stays where it is:** the editor's own left rail (Form, Layers, Blocks, Keys), the preview, the right panel and its rail (Edit, Info, History, Config), and Publish ▾.
- **The editor's "Content" drawer** (open another page without leaving) is kept: Storyblok has the same quick switch.

### 3.3 Opening a page

- A row in the content list, a page on the dashboard, a page in the Block library, or a search result opens the editor at its new address in the same tab, as now.
- Payload's page redirect (studio-in-admin.md §3) sends `/admin/collections/pages/<id>` to the new address (by way of `/admin/studio/pages/<id>`, which looks up the page's site and folder).

## 4. Other gaps, smaller

1. **"Content type", not "Template".** The content list's column, its filter and the Create new form say "Content type", as Storyblok does. The field itself stays `template`.
2. **Authors in Content.** In Storyblok an author is a story in a folder. Here authors are their own collection (pages link to them, and author pages are served at `/authors/<slug>`). Options: list them in Content as a virtual "Authors" folder with content type "Author", edited in the studio's form view (authors have no blocks); or leave them in Payload's admin for now.
3. **Members on site cards:** "4 members" on each card, counted as the dashboard counts users.
4. **Preview before save:** Storyblok re-renders the story in the browser as you type. The studio's blocks render on the server, so it keeps saving the draft first (800 ms after typing stops), then reloading the preview. That is about a second, measured at 1.33 s. Changing that would mean rendering every block in the browser too; it is not proposed.
5. **Settings** (site admins) is still to build, as planned in studio-admin.md §2.

## 5. Steps

1. **Editor in Content:** the new address and redirects, the sidebar as icons, the breadcrumb top bar, Close back to the list. Browser tests: open from the list, a folder and the dashboard; breadcrumb parts; Close keeps the list's view; old addresses and Payload's redirect; save-first when leaving through the sidebar.
2. **Naming and site cards:** "Content type", members on cards.
3. **Authors in Content**, if chosen (§4.2).
4. **Settings.**

## 6. Decided (2026-12-07)

1. **Address:** A, the folder path and the id: `…/content/<folder path>/~/<page id>`.
2. **Sidebar in the editor:** icons, with Content highlighted (Storyblok's layout).
3. **Authors:** later, after the editor move (step 3), as a virtual Authors folder in Content.

## 7. Step 3: authors in Content (2026-12-07)

Authors stay their own collection (pages link to them; their pages are served at `/authors/<slug>`). The studio shows them as Storyblok shows an author folder:

- **An "Authors" folder** at the top of the site's Content, first among the folders, at `…/content/authors` (the address of the author pages on the site). It lists the site's authors with the page columns: status, name and address, content type "Author", last update and last editor.
- **A real folder cannot use `/authors`**: the CMS refuses it, so the address is never ambiguous.
- **Inside the folder:** search, the status filter and sort apply to the authors; the folder does not go site-wide. Create new makes an author (name only). Bulk actions: publish, unpublish and delete (authors are not moved). No favourites for authors.
- **Opening an author:** `…/content/authors/~/<id>`, the same editor: breadcrumb "Content / Authors / name", autosave, Save now, Publish ▾ (with Schedule), History, Info, the lock. It opens with the preview of the author's page (`/authors/<slug>`), like a page: the preview token names the author (`collection: 'authors'`), and the site renders the author's latest draft (added 2026-12-07; first built form-only). Its fields are the author's (profile, links, SEO); the Layers and Blocks rails work on the rich text that allows blocks.
- **The dashboard:** activity lines about authors open the author.
- **Outside the folder:** site-wide search and filters list pages and folders, as now. Payload's own author form keeps working; it is not redirected to the studio.

## 8. Step 4: Settings (2026-12-07)

Settings is the last item of the site's sidebar (gear icon), at `…/sites/<site>/settings`. It is shown to site admins and super-admins only (studio-admin.md §2); others get a 404. Payload checks every change again with the user's own access. It has four sections, listed on the left as in Storyblok:

- **General:** the site record. Site admins change the name; the slug, status and domains are shown, and only super-admins may change them (Payload's field access already says so). Saved with a Save button, not autosave.
- **Navigation & tracking:** the site's settings document (menus, footer, organization schema, tracking). It opens in the studio's editor, in the form view, like an author: Save now, Publish, History and the lock. The breadcrumb is "Settings / Navigation & tracking"; Close goes back to Settings. It has no schedule (Payload does not schedule this collection). Site settings keep no autosave version, so each save makes a draft version (Payload keeps the last 50).
- **Members:** who has a role on the site (name, email, role). Read-only: only super-admins may create users or change roles (Users access), and they do it in Payload's Users; a link takes them there.
- **Redirects:** the site's redirects (from, to, type), searchable, read-only for now, with a link to Payload's Redirects for changes. Moving a page already adds its redirect.

Not in this step: inviting members or changing roles from the studio (it needs a change to Users access), editing redirects in the studio, and API tokens or webhooks (not part of this CMS).
