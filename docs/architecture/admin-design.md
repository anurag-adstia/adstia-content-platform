# Admin (Payload CMS) design

How the CMS admin is organised, and why. The full migration design is in
`payload-migration-design.md`.

## Navigation

| Group | Contains | Notes |
| --- | --- | --- |
| Pages | Site Pages, Insurance Pages, Carrier Pages, Legal Pages | Everything with a URL on the site, apart from author profiles |
| People | Authors | Author profiles are pages too (`/authors/<name>`) |
| Media | Media | Images and PDFs |
| Site settings | Site Navigation, Organization Schema | Site-wide data; admins only |
| Admin | Users | Admins only |

Groups are defined once in `src/payload/collections/slugs.ts` (`ADMIN_GROUPS`). Every collection has a
one-line description above its list view, and lists can be searched by name and URL.

## Roles

Defined in `src/payload/access/roles.ts`.

| | Admin | Editor | Public API |
| --- | --- | --- | --- |
| Read published pages | ✓ | ✓ | ✓ |
| Read drafts and versions | ✓ | ✓ | |
| Create, edit and publish pages, authors and media | ✓ | ✓ | |
| Delete pages, authors and media | ✓ | | |
| Edit navigation and Organization schema | ✓ | | |
| Manage users and roles | ✓ | own profile only, no role change | |

The first user created becomes an admin. Every later user is an editor by default. An `ai-agent`
role (drafts only) will be added with AI page generation.

## One factory for every page collection

`src/payload/collections/shared/pageCollection.ts` gives every page collection the same behaviour, so
each collection file only describes its own content:

- Name field, URL fields and publish dates.
- Drafts, autosave (800 ms), version history (50 per document).
- Live preview and the Preview button.
- Access rules (above).
- List view: columns, search, 50 per page.
- `storyblokUuid` for the migration, hidden unless it has a value.

## URLs

Editors set **Parent path** (e.g. `car-insurance/types`) and **Slug** (e.g. `gap-insurance`).
**URL path** (`fullSlug`) is generated from them and is read-only, so the two can't drift apart.

- An empty slug is filled in from the name (`"Gap Insurance: What's Covered?"` →
  `gap-insurance-whats-covered`).
- The slug is one URL segment; a slash or space is rejected with a hint to use Parent path.
- A URL must be unique across **all** page collections. A clash is reported on the slug field,
  naming the page that already uses it.
- Duplicating a page gives it `<slug>-copy` and `<name> (copy)`, so Duplicate always works.
- Drafts may be saved without a URL; publishing requires one.
- Authors get `authors` as their default parent path. The homepage is slug `home`, no parent.

The site still looks pages up by `fullSlug`, so the frontend and the migration are unchanged
(the migration sets `parentPath` and `slug` from Storyblok's `full_slug`).

## Editing forms

- Insurance and carrier pages: **Content** · (**Carrier review**) · **Authors** · **Page settings** · **SEO**.
  Page settings is split into Display, State targeting, Last updated date, Related articles and
  Legacy (Storyblok fields not used by the site). Rarely used sections start collapsed.
- Storyblok-internal fields are hidden (e.g. `pageType` on article pages, which never changes).
- Field labels and help text use editor language ("Written by", "Hide from search engines"). The
  stored field names stay the same as in Storyblok, so data and rendering are unaffected.
- SEO fields give the recommended lengths.
- The block picker groups the 28 blocks into Content, Charts, Carrier cards and Page sections.
- Media needs alt text for new uploads. The migration passes `context.migration` because many
  Storyblok assets have none.

## Verification

Checked against a throwaway database: 30 behaviour checks (roles, URL generation, cross-collection
clashes, duplicate, publish dates, access, media alt text), every admin screen rendering with its
new labels, and a published page rendering on the site. These checks become committed
integration tests in P0 (design §9).
