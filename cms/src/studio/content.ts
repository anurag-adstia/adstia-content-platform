import type { PostgresAdapter } from '@payloadcms/db-postgres';
import { sql } from '@payloadcms/db-postgres';
import type {
  ContentCrumb as Crumb,
  ContentFilters,
  ContentList,
  ContentSort,
  ContentStatus,
  FolderRow,
  LastEditor,
  PageRow,
} from '@adstia/sdk';
import type { Payload, PayloadRequest } from 'payload';

import { isSuperAdminUser, sitesWithRole } from '../access/roles';
import { folderContentSizes } from '../lib/folderSizes';
import { AUTHORS_BASE_PATH } from '../lib/paths';

/**
 * The studio's content list (studio-admin.md §5, §12): one site's folders and pages, with each
 * page's latest version (a draft may have renamed or moved it), its status and its last editor.
 * Read with SQL because the REST API cannot compare versions or join the activity log; the
 * caller is checked to have a role on the site first (`memberSite`).
 */

type User = NonNullable<PayloadRequest['user']>;
type SQL = ReturnType<typeof sql>;

export const PAGE_SIZE = 50;
export const CONTENT_STATUSES = [
  'published',
  'changed',
  'draft',
] as const satisfies ContentStatus[];
export const CONTENT_SORTS = ['name', 'updated', 'path'] as const satisfies ContentSort[];

export interface ContentQuery {
  site: number;
  /** The folder's path ("/car-insurance"); null for the top level. */
  folderPath: string | null;
  search: string | null;
  /** Content type: a page type id (dynamic-pages.md §7). */
  template: string | null;
  status: ContentStatus | null;
  author: number | null;
  editor: number | null;
  /** Page ids: only these (the favourites toggle). */
  ids: number[] | null;
  /** Every page of the site, flat (the editor's Content drawer). */
  all: boolean;
  sort: ContentSort;
  offset: number;
}

const positiveInt = (value: string | null): number | null => {
  if (value === null || !/^\d{1,9}$/.test(value)) return null;
  const number = Number(value);
  return number > 0 ? number : null;
};

/** Reads the query string; anything malformed is dropped, never passed to SQL. Pure. */
export function parseContentQuery(params: URLSearchParams): ContentQuery | null {
  const site = positiveInt(params.get('site'));
  if (site === null) return null;
  const folder = params.get('folder');
  const search = params.get('q')?.trim() ?? '';
  const template = params.get('template');
  const status = params.get('status');
  const sort = params.get('sort');
  const ids = params.get('ids');
  return {
    site,
    folderPath: folder && /^(\/[a-z0-9-]+)+$/.test(folder) ? folder : null,
    search: search.length >= 2 ? search.slice(0, 100) : null,
    template: template && /^[a-zA-Z0-9-]{1,40}$/.test(template) ? template : null,
    status: CONTENT_STATUSES.find((value) => value === status) ?? null,
    author: positiveInt(params.get('author')),
    editor: positiveInt(params.get('editor')),
    ids:
      ids === null
        ? null
        : ids
            .split(',')
            .map((id) => positiveInt(id))
            .filter((id): id is number => id !== null)
            .slice(0, 500),
    sort: CONTENT_SORTS.find((value) => value === sort) ?? 'name',
    all: params.get('all') === '1',
    offset: Math.min(positiveInt(params.get('offset')) ?? 0, 100_000),
  };
}

/** Searching, filtering, the favourites toggle or `all`: the whole site, flat (§12). */
export const isSiteWide = (query: ContentQuery) =>
  Boolean(
    query.all ||
    query.search ||
    query.template ||
    query.status ||
    query.author ||
    query.editor ||
    query.ids,
  );

/** The site id, if the user has a role on it (super-admins: any existing site); else null. */
export async function memberSite(payload: Payload, user: User, site: unknown) {
  const id = typeof site === 'number' ? site : positiveInt(typeof site === 'string' ? site : null);
  if (id === null) return null;
  if (!isSuperAdminUser(user) && !sitesWithRole(user).some((own) => Number(own) === id)) {
    return null;
  }
  const exists = await payload.count({
    collection: 'sites',
    where: { id: { equals: id } },
    overrideAccess: true,
  });
  return exists.totalDocs > 0 ? id : null;
}

const db = (payload: Payload) => (payload.db as unknown as PostgresAdapter).drizzle;

/** `%`, `_` and `\` match themselves. */
const likePattern = (search: string) => `%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

const and = (parts: SQL[]) => sql.join(parts, sql` and `);

const iso = (value: unknown) =>
  value instanceof Date ? value.toISOString() : new Date(String(value)).toISOString();

const editorOf = (row: { editor_id: unknown; editor_name: unknown }): LastEditor | null =>
  row.editor_name || row.editor_id
    ? {
        id: row.editor_id == null ? null : Number(row.editor_id),
        name: String(row.editor_name ?? 'System'),
      }
    : null;

/** A folder of the site by path, and its parents (top first). Null if there is none. */
async function folderChain(payload: Payload, site: number, path: string) {
  const result = await db(payload).execute<{
    id: number;
    name: string;
    path: string;
    parent_id: number | null;
  }>(sql`
    with recursive chain as (
      select id, name, path, parent_id, 0 as depth from "payload"."folders"
       where site_id = ${site} and path = ${path}
      union all
      select f.id, f.name, f.path, f.parent_id, c.depth + 1 from "payload"."folders" f
        join chain c on f.id = c.parent_id
       where c.depth < 20
    )
    select id, name, path, parent_id from chain order by depth desc`);
  if (result.rows.length === 0) return null;
  const chain = result.rows.map((row) => ({ id: Number(row.id), name: row.name, path: row.path }));
  return { folder: chain.at(-1)!, crumbs: chain.slice(0, -1) };
}

/** The Authors folder (studio-editor-in-content.md §7): the site's authors, not a folder record. */
export const AUTHORS_FOLDER: Crumb = { id: 0, name: 'Authors', path: AUTHORS_BASE_PATH };

/** Inside the Authors folder: search, status and sort stay in it. */
const inAuthors = (query: ContentQuery) =>
  query.folderPath === AUTHORS_BASE_PATH && !query.all && !query.ids;

/** The list for one screen (pages from `offset`, 50 at a time). Null if the folder is unknown. */
export async function listContent(
  payload: Payload,
  query: ContentQuery,
): Promise<ContentList | null> {
  if (inAuthors(query)) {
    const authors = await listAuthors(payload, query);
    return { folder: AUTHORS_FOLDER, crumbs: [], siteWide: false, folders: [], ...authors };
  }
  const siteWide = isSiteWide(query);
  let folder: Crumb | null = null;
  let crumbs: Crumb[] = [];
  if (!siteWide && query.folderPath) {
    const chain = await folderChain(payload, query.site, query.folderPath);
    if (!chain) return null;
    ({ folder, crumbs } = chain);
  }

  const [folders, pages, authors] = await Promise.all([
    listFolders(payload, query, siteWide, folder),
    listPages(payload, query, siteWide, folder),
    // The top level starts with the Authors folder.
    !siteWide && !folder ? authorsFolder(payload, query.site) : null,
  ]);
  return { folder, crumbs, siteWide, folders: authors ? [authors, ...folders] : folders, ...pages };
}

/** The Authors folder's row: last changed when its latest author was. */
async function authorsFolder(payload: Payload, site: number): Promise<FolderRow> {
  const result = await db(payload).execute<{
    updated_at: unknown;
    editor_id: unknown;
    editor_name: unknown;
  }>(sql`
    select x.updated_at, a.user_id as editor_id, a.user_name as editor_name
      from (select id, updated_at from "payload"."authors" where site_id = ${site}
             order by updated_at desc limit 1) x
      left join lateral (
        select user_id, user_name from "payload"."activity" a
         where a.doc_collection = 'authors' and a.doc_id = x.id
         order by a.updated_at desc, a.id desc limit 1
      ) a on true`);
  const row = result.rows[0];
  return {
    ...AUTHORS_FOLDER,
    slug: AUTHORS_BASE_PATH.slice(1),
    updatedAt: row ? iso(row.updated_at) : new Date(0).toISOString(),
    lastEditor: row ? editorOf(row) : null,
    virtual: true,
  };
}

/** The site's authors as list rows, each as its latest version shows it. */
async function listAuthors(
  payload: Payload,
  query: ContentQuery,
): Promise<{ pages: PageRow[]; totalPages: number }> {
  const where: SQL[] = [];
  if (query.search) {
    const like = likePattern(query.search);
    where.push(sql`(x.name ilike ${like} or x.slug ilike ${like} or x.path ilike ${like})`);
  }
  if (query.status === 'published')
    where.push(sql`x.live = 'published' and x.latest = 'published'`);
  if (query.status === 'changed') where.push(sql`x.live = 'published' and x.latest <> 'published'`);
  if (query.status === 'draft') where.push(sql`x.live is distinct from 'published'`);
  if (query.editor) where.push(sql`a.user_id = ${query.editor}`);

  const result = await db(payload).execute<{
    id: number;
    name: string | null;
    slug: string | null;
    path: string | null;
    live: string | null;
    latest: string | null;
    updated_at: unknown;
    editor_id: unknown;
    editor_name: unknown;
    total: unknown;
  }>(sql`
    select x.id, x.name, x.slug, x.path, x.live, x.latest, x.updated_at,
           a.user_id as editor_id, a.user_name as editor_name, count(*) over () as total
      from (
        select p.id, p._status::text as live,
               case when v.id is null then p.name else v.version_name end as name,
               case when v.id is null then p.slug else v.version_slug end as slug,
               case when v.id is null then p.path else v.version_path end as path,
               case when v.id is null then p._status::text else v.version__status::text end as latest,
               greatest(p.updated_at, v.updated_at) as updated_at
          from "payload"."authors" p
          left join lateral (
            select id, version_name, version_slug, version_path, version__status, updated_at
              from "payload"."_authors_v"
             where parent_id = p.id and latest = true
             order by updated_at desc limit 1
          ) v on true
         where p.site_id = ${query.site}
      ) x
      left join lateral (
        select user_id, user_name from "payload"."activity" a
         where a.doc_collection = 'authors' and a.doc_id = x.id
         order by a.updated_at desc, a.id desc limit 1
      ) a on true
     ${where.length ? sql`where ${and(where)}` : sql``}
     order by ${PAGE_ORDER[query.sort]}
     limit ${PAGE_SIZE} offset ${query.offset}`);

  const total = result.rows[0] ? Number(result.rows[0].total) : 0;
  return {
    totalPages: total,
    pages: result.rows.map((row) => ({
      id: Number(row.id),
      name: row.name ?? `Author ${row.id}`,
      slug: row.slug,
      path: row.path,
      template: 'author',
      status:
        row.live !== 'published' ? 'draft' : row.latest === 'published' ? 'published' : 'changed',
      updatedAt: iso(row.updated_at),
      lastEditor: editorOf(row),
      collection: 'authors' as const,
    })),
  };
}

const FOLDER_ORDER: Record<ContentSort, SQL> = {
  name: sql`lower(f.name), f.id`,
  updated: sql`f.updated_at desc, f.id`,
  path: sql`f.path, f.id`,
};

async function listFolders(
  payload: Payload,
  query: ContentQuery,
  siteWide: boolean,
  folder: Crumb | null,
): Promise<FolderRow[]> {
  // Site-wide, folders take part only in a plain search (they have no template, status...).
  if (
    siteWide &&
    (!query.search || query.template || query.status || query.author || query.editor || query.ids)
  ) {
    return [];
  }
  const where: SQL[] = [sql`f.site_id = ${query.site}`];
  if (siteWide) {
    const like = likePattern(query.search!);
    where.push(sql`(f.name ilike ${like} or f.path ilike ${like})`);
  } else {
    where.push(folder ? sql`f.parent_id = ${folder.id}` : sql`f.parent_id is null`);
  }
  const result = await db(payload).execute<{
    id: number;
    name: string;
    slug: string | null;
    path: string | null;
    updated_at: unknown;
    editor_id: unknown;
    editor_name: unknown;
  }>(sql`
    select f.id, f.name, f.slug, f.path, f.updated_at, a.user_id as editor_id, a.user_name as editor_name
      from "payload"."folders" f
      left join lateral (
        select user_id, user_name from "payload"."activity" a
         where a.doc_collection = 'folders' and a.doc_id = f.id
         order by a.updated_at desc, a.id desc limit 1
      ) a on true
     where ${and(where)}
     order by ${FOLDER_ORDER[query.sort]}
     limit 500`);
  const ids = result.rows.map((row) => Number(row.id));
  const sizes = await folderContentSizes(db(payload), query.site, ids);
  return result.rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    slug: row.slug,
    path: row.path,
    updatedAt: iso(row.updated_at),
    size: sizes.get(Number(row.id)) ?? 0,
    lastEditor: editorOf(row),
  }));
}

const PAGE_ORDER: Record<ContentSort, SQL> = {
  name: sql`lower(x.name), x.id`,
  updated: sql`x.updated_at desc, x.id`,
  path: sql`x.path, x.id`,
};

const BYLINE_PATHS = [
  'version.author',
  'version.editor',
  'version.reviewer',
  'version.dataReviewer',
];

async function listPages(
  payload: Payload,
  query: ContentQuery,
  siteWide: boolean,
  folder: Crumb | null,
): Promise<{ pages: PageRow[]; totalPages: number }> {
  const where: SQL[] = [];
  if (!siteWide) where.push(folder ? sql`x.folder_id = ${folder.id}` : sql`x.folder_id is null`);
  if (query.search) {
    const like = likePattern(query.search);
    where.push(sql`(x.name ilike ${like} or x.slug ilike ${like} or x.path ilike ${like})`);
  }
  if (query.template) where.push(sql`x.template = ${query.template}`);
  if (query.status === 'published')
    where.push(sql`x.live = 'published' and x.latest = 'published'`);
  if (query.status === 'changed') where.push(sql`x.live = 'published' and x.latest <> 'published'`);
  if (query.status === 'draft') where.push(sql`x.live is distinct from 'published'`);
  if (query.author) {
    where.push(sql`exists (
      select 1 from "payload"."_pages_v_rels" r
       where r.parent_id = x.version_id and r.authors_id = ${query.author}
         and r.path in (${sql.join(
           BYLINE_PATHS.map((path) => sql`${path}`),
           sql`, `,
         )}))`);
  }
  if (query.editor) where.push(sql`a.user_id = ${query.editor}`);
  if (query.ids) {
    if (query.ids.length === 0) return { pages: [], totalPages: 0 };
    where.push(
      sql`x.id in (${sql.join(
        query.ids.map((id) => sql`${id}`),
        sql`, `,
      )})`,
    );
  }

  // x: each page as its latest version shows it (every page has one; the live row otherwise).
  const result = await db(payload).execute<{
    id: number;
    name: string | null;
    slug: string | null;
    path: string | null;
    template: string | null;
    live: string | null;
    latest: string | null;
    updated_at: unknown;
    size: unknown;
    editor_id: unknown;
    editor_name: unknown;
    total: unknown;
  }>(sql`
    select x.id, x.name, x.slug, x.path, x.template, x.live, x.latest, x.updated_at, x.size,
           a.user_id as editor_id, a.user_name as editor_name, count(*) over () as total
      from (
        select p.id, p._status::text as live,
               case when v.id is null then p.name else v.version_name end as name,
               case when v.id is null then p.slug else v.version_slug end as slug,
               case when v.id is null then p.path else v.version_path end as path,
               case when v.id is null then p.page_type_id::text else v.version_page_type_id::text end as template,
               case when v.id is null then p._status::text else v.version__status::text end as latest,
               case when v.id is null then p.folder_id else v.version_folder_id end as folder_id,
               case when v.id is null then p.content_size else v.version_content_size end as size,
               greatest(p.updated_at, v.updated_at) as updated_at,
               v.id as version_id
          from "payload"."pages" p
          left join lateral (
            select id, version_name, version_slug, version_path, version_page_type_id,
                   version__status, version_folder_id, version_content_size, updated_at
              from "payload"."_pages_v"
             where parent_id = p.id and latest = true
             order by updated_at desc limit 1
          ) v on true
         where p.site_id = ${query.site}
      ) x
      left join lateral (
        select user_id, user_name from "payload"."activity" a
         where a.doc_collection = 'pages' and a.doc_id = x.id
         order by a.updated_at desc, a.id desc limit 1
      ) a on true
     ${where.length ? sql`where ${and(where)}` : sql``}
     order by ${PAGE_ORDER[query.sort]}
     limit ${PAGE_SIZE} offset ${query.offset}`);

  const total = result.rows[0] ? Number(result.rows[0].total) : 0;
  return {
    totalPages: total,
    pages: result.rows.map((row) => ({
      id: Number(row.id),
      name: row.name ?? `Page ${row.id}`,
      slug: row.slug,
      path: row.path,
      template: row.template ?? '',
      status:
        row.live !== 'published' ? 'draft' : row.latest === 'published' ? 'published' : 'changed',
      updatedAt: iso(row.updated_at),
      size: row.size === null || row.size === undefined ? null : Number(row.size),
      lastEditor: editorOf(row),
    })),
  };
}

/** The choices of the author and last-editor filters. */
export async function contentFilters(payload: Payload, site: number): Promise<ContentFilters> {
  const [authors, editors] = await Promise.all([
    db(payload).execute<{ id: number; name: string; path: string | null }>(sql`
      select id, name, path from "payload"."authors" where site_id = ${site} order by lower(name), id`),
    db(payload).execute<{ id: number; name: string }>(sql`
      select distinct on (user_id) user_id as id, user_name as name from "payload"."activity"
       where site_id = ${site} and user_id is not null
       order by user_id, updated_at desc`),
  ]);
  return {
    // Two authors may share a name: the path tells them apart.
    authors: authors.rows.map((row) => ({
      id: Number(row.id),
      name: authors.rows.some((other) => other.id !== row.id && other.name === row.name)
        ? `${row.name} (${row.path ?? row.id})`
        : row.name,
    })),
    editors: editors.rows
      .map((row) => ({ id: Number(row.id), name: row.name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}
