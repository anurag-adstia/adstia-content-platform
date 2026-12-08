import type {
  ContentAction,
  ContentActionResult,
  ContentParams,
  ContentSort,
  ContentStatus,
} from '@adstia/sdk';

/** The content list's own query string (studio-admin.md §5: the URL keeps the view). */
export interface ContentView {
  q: string;
  template: string;
  status: ContentStatus | '';
  author: number | null;
  editor: number | null;
  sort: ContentSort;
  favorites: boolean;
}

export const STATUS_LABELS: Record<ContentStatus, string> = {
  published: 'Published',
  changed: 'Changed since published',
  draft: 'Draft',
};

export const SORT_LABELS: Record<ContentSort, string> = {
  name: 'Name',
  updated: 'Last update',
  path: 'Path',
};

const SEGMENT = /^[a-z0-9-]+$/;

/** `/admin/studio/sites/x/content/car-insurance/types` → "/car-insurance/types"; undefined if malformed. */
export function folderPathOf(segments: string[] | undefined): string | null | undefined {
  if (!segments || segments.length === 0) return null;
  return segments.every((segment) => SEGMENT.test(segment)) ? `/${segments.join('/')}` : undefined;
}

type Search = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? '';
const id = (value: string) => (/^\d{1,9}$/.test(value) && Number(value) > 0 ? Number(value) : null);

/** Reads the list's query string; anything unknown falls back to the default. Pure. */
export function viewOf(search: Search): ContentView {
  const status = first(search.status);
  const sort = first(search.sort);
  return {
    q: first(search.q).slice(0, 100),
    template: /^[a-zA-Z0-9-]{1,40}$/.test(first(search.template)) ? first(search.template) : '',
    status: status in STATUS_LABELS ? (status as ContentStatus) : '',
    author: id(first(search.author)),
    editor: id(first(search.editor)),
    sort: sort in SORT_LABELS ? (sort as ContentSort) : 'name',
    favorites: first(search.fav) === '1',
  };
}

/** Searching, filtering or favourites: the whole site (§12). Searches need 2 characters. */
export const isSiteWide = (view: ContentView) =>
  view.q.trim().length >= 2 ||
  Boolean(view.template || view.status || view.author || view.editor || view.favorites);

export const filterCount = (view: ContentView) =>
  [view.template, view.status, view.author, view.editor].filter(Boolean).length;

/** What the CMS is asked for. */
export function contentParams(
  view: ContentView,
  folderPath: string | null,
  favoritePages: number[],
): ContentParams {
  const q = view.q.trim();
  return {
    folder: folderPath,
    q: q.length >= 2 ? q : null,
    template: view.template || null,
    status: view.status || null,
    author: view.author,
    editor: view.editor,
    ids: view.favorites ? favoritePages : null,
    sort: view.sort === 'name' ? null : view.sort,
  };
}

/** The address of a view of the list; default values are left out. */
export function contentHref(
  siteSlug: string,
  folderPath: string | null,
  view: Partial<ContentView> = {},
): string {
  const query = new URLSearchParams();
  if (view.q?.trim()) query.set('q', view.q.trim());
  if (view.template) query.set('template', view.template);
  if (view.status) query.set('status', view.status);
  if (view.author) query.set('author', String(view.author));
  if (view.editor) query.set('editor', String(view.editor));
  if (view.sort && view.sort !== 'name') query.set('sort', view.sort);
  if (view.favorites) query.set('fav', '1');
  const search = query.toString();
  return `/admin/studio/sites/${siteSlug}/content${folderPath ?? ''}${search ? `?${search}` : ''}`;
}

const DONE: Record<ContentAction, string> = {
  publish: 'published',
  unpublish: 'unpublished',
  move: 'moved',
  delete: 'deleted',
};

export interface ActionSummary {
  /** "3 published." */
  done: string | null;
  /** Documents with something to say (done with a note, or not done), by name. */
  details: { name: string; ok: boolean; text: string }[];
  failed: number;
}

/** What a bulk action did, for the editor. Pure. */
export function summarize(
  action: ContentAction,
  results: ContentActionResult[],
  nameOf: (collection: string, id: number) => string,
): ActionSummary {
  const done = results.filter((result) => result.ok && !result.note).length;
  const details = results
    .filter((result) => !result.ok || result.note)
    .map((result) => ({
      name: nameOf(result.collection, result.id),
      ok: result.ok,
      text: result.ok ? (result.note ?? '') : result.message,
    }));
  return {
    done: done > 0 ? `${done} ${DONE[action]}.` : null,
    details,
    failed: results.filter((result) => !result.ok).length,
  };
}

/**
 * A page in the editor, inside Content (studio-editor-in-content.md §3.1):
 * `/admin/studio/sites/<site>/content/<folder path>/~/<id>`. The folder comes from the page's
 * path; when it is unknown or out of date the editor redirects to the right one.
 */
export function editorHref(
  siteSlug: string,
  id: number | string,
  path?: string | null,
  collection: 'pages' | 'authors' = 'pages',
): string {
  // Authors are always in the Authors folder (§7), whatever their path is yet.
  const folder = collection === 'authors' ? AUTHORS_FOLDER_PATH : folderOfPath(path);
  return `/admin/studio/sites/${siteSlug}/content${folder ?? ''}/~/${id}`;
}

/** The Authors folder of Content (the address of author pages on the site). */
export const AUTHORS_FOLDER_PATH = '/authors';

/** Where the browser tab keeps the site's last content list, for the editor's Close. */
export const listKeyOf = (siteSlug: string) => `studio:content-list:${siteSlug}`;

/** "/car-insurance/geico" → "/car-insurance"; top-level pages and the home page → null. */
export function folderOfPath(path: string | null | undefined): string | null {
  if (!path) return null;
  const parent = path.split('/').slice(0, -1).join('/');
  return parent || null;
}

/** The folders above the page, outermost first, named from the site's folders. Pure. */
export function folderCrumbs(
  folderPath: string | null,
  folders: { name: string; path: string }[],
): { name: string; path: string }[] {
  if (!folderPath) return [];
  const names = new Map(folders.map((folder) => [folder.path, folder.name]));
  const parts = folderPath.split('/').filter(Boolean);
  return parts.map((part, index) => {
    const path = `/${parts.slice(0, index + 1).join('/')}`;
    return { name: names.get(path) ?? part, path };
  });
}

/** The content type New page starts on: the most common one, not Home. */
export const DEFAULT_NEW_PAGE_TEMPLATE = 'insurance';

/** A site has one home page: once it has one, New page does not offer Home again. */
export const SINGLE_PAGE_TEMPLATES = ['home'] as const;

/**
 * The content types New page offers, and the one it starts on: one-per-site types the site
 * already has are left out.
 */
export function newPageTemplates<T extends { value: string }>(
  options: T[],
  existing: readonly string[],
): { templates: T[]; initial: string } {
  const templates = options.filter(
    (option) =>
      !(SINGLE_PAGE_TEMPLATES as readonly string[]).includes(option.value) ||
      !existing.includes(option.value),
  );
  const initial =
    templates.find((option) => option.value === DEFAULT_NEW_PAGE_TEMPLATE)?.value ??
    templates[0]?.value ??
    '';
  return { templates, initial };
}

/** The most page templates New page lists for a site (§17). */
export const MAX_PAGE_TEMPLATES = 500;

/** A page marked "Use as a template", as New page's "Start from" lists it. */
export interface PageStarter {
  id: number;
  name: string;
  /** Its content type: a new page can start from it only with the same type. */
  template: string;
  path: string | null;
}

export const starterOf = (doc: Record<string, unknown>): PageStarter => ({
  id: Number(doc.id),
  name: String(doc.name ?? ''),
  template: String(doc.template ?? ''),
  path: typeof doc.path === 'string' ? doc.path : null,
});

/** The templates New page offers for a content type, by name. Pure. */
export const startersFor = (starters: readonly PageStarter[], template: string): PageStarter[] =>
  starters
    .filter((starter) => starter.template === template)
    .sort((a, b) => a.name.localeCompare(b.name));
