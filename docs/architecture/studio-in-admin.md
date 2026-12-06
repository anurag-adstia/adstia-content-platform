# Studio inside Payload's admin

Status: **draft for review**. Decided with the product owner on 2026-12-06:

- The studio stops being a separate app (`frontend/studio`). It moves into Payload's admin in `backend/cms`, so editing has one place, one login and one less app to deploy. This revises decision D6 again ([design.md](design.md)); the editor itself ([studio.md](studio.md), [studio-admin.md](studio-admin.md)) does not change.
- **Everything moves:** the sites list, the site dashboard, the content list (folders, filters, bulk actions) and the visual editor. Payload's own collection lists stay as they are for everything else.
- **Opening a page goes to the visual editor.** Payload's form stays one click away ("Edit as form").
- **Studio screens are full screen:** the studio's own top bar and rails, no Payload sidebar, and a link back to the rest of the admin.

`backend/api` and `frontend/web` are not affected, except for one environment variable on the web app (§6).

---

## 1. What editors see

| Today                                         | After the move                                                                                                          |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Studio at its own address, with its own login | Studio at `/admin/studio/…` on the CMS, signed in with the Payload admin login                                          |
| `studio…/` sites list                         | `/admin/studio`                                                                                                         |
| `studio…/sites/:slug` dashboard               | `/admin/studio/sites/:slug`                                                                                             |
| `studio…/sites/:slug/content/…` content list  | `/admin/studio/sites/:slug/content/…`                                                                                   |
| `studio…/sites/:slug/pages/:id` editor        | `/admin/studio/sites/:slug/pages/:id`                                                                                   |
| Payload: Pages › a page opens Payload's form  | Opens the studio editor for that page. "Edit as form" in the studio's top bar opens Payload's form (`…/pages/:id?form`) |
| Payload's sidebar                             | Gets a **Studio** link at the top. The rest of the admin (users, sites, media, redirects, settings) is unchanged        |
| Studio's "← Affordable Plans" and sites list  | Unchanged, plus an **Admin** link in the studio's top bar back to Payload's admin                                       |

Everything inside the studio screens stays exactly as built in A1–A4 and milestones 1–5. Its look, keys, autosave and preview do not change.

## 2. How it fits into Payload (checked in Payload 3.94 source)

- **Custom admin views.** Each studio screen is an entry in `admin.components.views` with its own `path` (`/studio`, `/studio/sites/:slug`, `/studio/sites/:slug/content/:folder*`, `/studio/sites/:slug/pages/:id`, `/studio/pages/:id`). Payload renders a custom view at a path of its own **with no template**: no sidebar and no header, which gives full screen without fighting Payload's layout (`@payloadcms/next` `views/Root/getRouteData.js`: no `templateType` for routes outside collections and globals).
- **Server components.** Each view is a React server component that gets `initPageResult` from Payload: the signed-in `user`, `req` and `payload`. The studio's server pages become these views almost unchanged; only the way they get the editor and the CMS client changes (§4).
- **Client components and Server Actions** work as they do in the studio: the CMS is a Next 16 app like the studio, with the same React version.
- **Signed out.** Payload does not protect custom views by itself. Every studio view starts with the same check: no `user`, then a redirect to `/admin/login?redirect=<this address>`. A test covers each view.

## 3. Opening a page goes to the studio

A redirect in the CMS's Next proxy (`backend/cms/src/proxy.ts`, rules in `src/studio/lib/entry.ts`): `GET /admin/collections/pages/:id` goes to `/admin/studio/pages/:id`, which finds the page's site and goes on to the editor. It does **not** redirect:

- `?form` (the "Edit as form" link in the editor's top bar, which saves first);
- any sub-view (`/versions`, `/api`, `/preview`), `/admin/collections/pages/create`, lists and other collections;
- a navigation from one of Payload's own page screens (form, create, versions), told by the request's `Referer`: Payload moves within them itself (Duplicate, the Edit tab), and an editor who chose the form stays in it;
- a page just made in Payload's create form. With autosave on, Payload creates the page on the server and redirects to its address, so nothing in that request says where it came from. Opening the create form therefore sets a cookie (`studio-created-in-form`, 60 seconds, path `/admin/collections/pages`), which the new page's first address uses once.

A proxy redirect was chosen over replacing Payload's edit view: replacing it would remove Payload's form, which "Edit as form" still needs, and Payload's own view component is not part of its public API. The proxy also covers Payload's in-app navigation, which fetches the same address.

## 4. Sign-in and data

- **One login.** The studio's login page, its `studio_session` cookie and its token refresh (`frontend/studio/src/proxy.ts`) are removed. The studio uses Payload's admin cookie (`payload-token`), which Payload's admin already refreshes while the editor works, and its login page.
- **Data, in two steps:**
  1. **Move as is.** The studio's server code keeps calling the CMS through `@adstia/sdk` (`StudioApi`, 24 calls), now to its own server, with the editor's `payload-token`. This moves the code without rewriting how it reads and writes, so the browser tests from A1–A4 and milestones 1–5 can confirm nothing changed.
  2. **Direct calls.** Then each `StudioApi` call is replaced by Payload's local API with the editor's `user` and `overrideAccess: false`, so access is checked exactly as over HTTP, and the `/api/studio/*` endpoint handlers are called as functions. This removes an HTTP round trip from every save and page load. The SDK's studio client is deleted when nothing uses it.
- **Uploads** go from the browser straight to Payload's `POST /api/media`, now on the same address, instead of through a Server Action. The 11 MB Server Action limit is no longer needed; Payload's own upload limit applies, and the 10 MB and file-type checks stay in the form.

## 5. Styles

The studio is styled with Tailwind 4; Payload's admin has its own global styles in the `payload-default` CSS layer. Neither may change the other:

- The studio's CSS is loaded only by the studio views. Tailwind's base reset (preflight) applies only inside the studio's root element (`.studio`, with CSS `@scope`), so Payload's pages keep their look even after visiting the studio.
- Tailwind utilities are class-based, and Payload does not use those class names, so they do not clash. Payload's element styles (headings, buttons, inputs) are reset inside `.studio` by the scoped preflight, which sits in a later layer than `payload-default`.
- A browser check compares screenshots of Payload's own pages (list, form, login) before and after the studio is added, and after visiting the studio.

## 6. What else changes

- **Preview:** the web app allows framing by the studio's origin (`STUDIO_ORIGIN`); this becomes the CMS's public address. The preview tokens are already signed with `PREVIEW_SECRET`, which the CMS has. The studio's `WEB_URL` setting (where the preview loads pages from) moves to the CMS's environment as `STUDIO_WEB_URL`.
- **Lexical:** the CMS already uses Lexical 0.50 through Payload. The studio's rich text uses the same copy, which removes the risk of two Lexical copies on one page.
- **Code layout:** `backend/cms/src/studio/` holds the moved code (`views/`, `components/`, `lib/`, `actions/`). Its unit tests move to `backend/cms/test/studio/` and run with the CMS's tests; the rich-text round-trip script moves with them.
- **Removed:** `frontend/studio` (and its port 3002), its login, session and proxy code, its place in the workspace and the boundary check (10 workspaces become 9).
- **Docs:** design.md D6, studio.md and studio-admin.md point here for where the studio lives; their editor designs stay valid.

## 7. Steps

Each step is a commit on `refactor/studio-into-payload-admin`, checked in the browser on the parity data before the next one.

1. **Skeleton:** one view (`/admin/studio`, the sites list) inside Payload, with the signed-out redirect, the scoped styles and the screenshot check of Payload's own pages. This settles the two risks (styles, auth) before anything else moves.
2. **Move all screens** with the SDK over HTTP (§4, step 1): dashboard, content list, editor, Server Actions, preview. The browser tests from A1–A4 and milestones 1–5 run against the new addresses.
3. **Entry points:** the page redirect with "Edit as form", the Studio link in Payload's sidebar and the Admin link in the studio.
4. **Direct calls** (§4, step 2), uploads straight to `/api/media`; the SDK's studio client removed when unused.
5. **Docs, CI and run instructions** for the single app. (`frontend/studio` itself is removed in step 2: once its code has moved it cannot build, and the workspace check would fail.)

## 8. Risks and checks

| Risk                                                                 | Check                                                                                                      |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Studio styles change Payload's pages, or Payload's styles the studio | Screenshot comparison of Payload's list, form and login; the studio browser tests (step 1)                 |
| A studio view reachable signed out                                   | A test per view: signed out goes to Payload's login and back                                               |
| A Payload upgrade changes how custom views render                    | The skeleton test (full screen, `user` present) runs in CI and fails on such a change                      |
| Something the editor does changes in the move                        | The A1–A4 and milestone 1–5 browser tests, unchanged except for addresses                                  |
| Direct calls skip access checks                                      | Every local API call passes the editor's `user` with `overrideAccess: false`; tests for a refusal per call |

## 9. Decided

- What `/admin` shows (2026-12-06, product owner): **Payload's dashboard stays**, with the Studio link added (step 3).

## 10. Progress

**Step 1 done** (2026-12-06): `/admin/studio` (the sites list) runs inside Payload's admin, full screen, from `backend/cms/src/studio/` (copied from `frontend/studio`; step 2 moves the rest with `git mv` and replaces the copies).

- **Signed out:** `/admin/studio` goes to `/admin/login?redirect=%2Fadmin%2Fstudio` and back after sign-in. Sign out uses Payload's `/admin/logout`. Unit tests cover the redirect and the editor's client; an integration test checks every studio view is under `/studio` and in the import map.
- **Styles, as built:** Payload bundles every admin component's CSS into one stylesheet for all admin pages, so the studio's CSS is loaded on Payload's pages too. That is why it must be scoped. A PostCSS plugin (`@adstia/config/postcss-studio-scope`, unit-tested), applied to `src/studio/**/*.css` only:
  - declares Tailwind's theme variables on `.studio` instead of `:root` (Payload uses some of the same names);
  - wraps Tailwind's reset in `@scope (.studio)`;
  - turns rem into px at 16px per rem, because Payload sets the page's root font size to 13px.
  - `.studio` itself gets 16px black text, and the studio resets what Payload styles globally that Tailwind's reset does not: heading font, line height and letter spacing; link focus outline and opacity; dialog width and colour.
- **Checked in the browser on parity data:**
  - Payload's dashboard, pages list, users list, a page's form and login have identical computed styles, element by element, on the old build and after visiting the studio.
  - The studio's sites list matches the separate app element by element (54 of 54).
  - Starring a site is saved.
  - No console errors.

**Step 2 done** (2026-12-06): every studio screen runs inside Payload's admin, and `frontend/studio` is gone.

- **Moved with `git mv`:**
  - `components/` and `lib/` into `backend/cms/src/studio/`, replacing step 1's copies;
  - the Server Actions (`actions.ts`, `content-actions.ts`, `editor-actions.ts`);
  - the app routes, which became the views `DashboardPage`, `ContentPage`, `EditorPage` and `PageAddress`;
  - the site layout, which became `SiteFrame`;
  - the tests, into `backend/cms/test/studio/` (163 unit tests run with the CMS's).
- **Removed:** the login page, `studio_session` and the token refresh proxy. The rich-text round trip is now `pnpm --filter @adstia/cms rich-text:roundtrip`.
- **Views** are registered under `/studio`. The content list uses `/studio/sites/:slug/content/:folder*` with `exact` (Payload's matcher is path-to-regexp 6). Views read the address from `params.segments` (`lib/route.ts`).
- **Titles:** Payload gives a custom view one fixed title and Next streams it in after the page renders. `DocumentTitle` puts the studio's title back ("Car Insurance · Editor · Adstia Studio").
- **Settings carried over:**
  - the 11 MB Server Action limit (removed in step 4);
  - `frame-ancestors 'none'` on `/admin/studio/*`;
  - `STUDIO_WEB_URL`, which was the studio app's `WEB_URL`;
  - the web app's `STUDIO_ORIGIN` is now the CMS's origin.
- **Checked in the browser on parity data**, against the old studio run from the previous commit:
  - the A1–A4 and milestone 4–5 tests give the same results, apart from addresses and ids;
  - every studio address goes to Payload's login when signed out, with the right return address;
  - Payload's own pages still have identical computed styles;
  - on a production build, keystroke to preview is 1.33 s (old: 1.32 s) and moving between folders takes 60–90 ms, as before;
  - no new console errors.

**Step 3 done** (2026-12-07): the entry points.

- **Studio** is the first link in Payload's sidebar (`beforeNavLinks`, Payload's own link classes).
- **Admin** sits in the studio's sidebar.
- **Edit as form** is in the editor's top bar.
- **The page redirect** follows §3. It has unit tests for every case above, including the Referer and the create cookie.
- **Checked in the browser on parity data:**
  - the Studio and Admin links work;
  - a row in Payload's pages list, and a typed page address, open the editor;
  - Edit as form saves pending typing, then shows Payload's form;
  - versions, other collections, Payload's create form (the new page stays in the form) and the versions view's Edit tab stay in Payload;
  - no console errors.
- **Found on the way:** Payload's create form creates a draft page when it opens. The first attempt sent that page to the studio, which is why the create cookie was added.

**Step 4 done** (2026-12-07): direct calls.

- **Sign-in:** `payload.auth` reads Payload's admin cookie, as Payload's own admin does. No token is passed around.
- **Data:** `src/studio/lib/local.ts` (`studioAs(payload, user)`) has the same calls and result shapes as the old HTTP client. Every call uses Payload's local API with the editor as `user` and `overrideAccess: false`, or calls the `/api/studio/*` handlers' functions. Refusals (4xx `APIError`s) are results, with Payload's field errors, as before. Integration tests in `src/studioLocal.int.test.ts` cover access across sites, field errors on publish, drafts, the content list, favourites and adding sites.
- **Uploads** go from the browser to `POST /api/media`. The 11 MB Server Action limit is gone (Next's 1 MB default applies to autosave).
- **Removed** from `@adstia/sdk`: the studio client (`createStudioClient`, `StudioApi`, login and refresh). Its shared types moved to `studioTypes.ts`. The `/api/studio/*` endpoints stay: the web app reads `preview-page`.
- **Checked in the browser on parity data:** A1–A4, milestones 4–5, the step 3 entry points and signed-out redirects give the same results as step 2, apart from ids and leftover test data. M5's upload is one `POST /api/media`. No new console errors.
- **Still open:** Payload's media collection accepts any `image/*` (SVG included) with no size limit. The studio's form blocks SVG and files over 10 MB, but only in the browser. Enforcing both in the collection would be a separate change.

**Step 5 done** (2026-12-07): docs and run instructions.

- **README:** the studio's address and how to open it. The first-run script now also writes a shared `PREVIEW_SECRET` into the cms and web env files.
- **Env examples:** `backend/cms/.env.example` gains `PREVIEW_SECRET` (it was missing, so a fresh setup had no preview). `frontend/web/.env.example` loses a duplicate `PREVIEW_SECRET`.
- **CI** is unchanged: the studio's unit and integration tests run with the CMS's in `pnpm turbo run lint typecheck test build`. The rich-text round trip needs a running CMS with content, so it stays a manual command.
