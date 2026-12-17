/** Types of the studio's content list endpoints (docs/architecture/studio-admin.md §12). */

export type ContentStatus = 'published' | 'changed' | 'draft';
export type ContentSort = 'name' | 'updated' | 'path';
export type ContentAction = 'publish' | 'unpublish' | 'move' | 'delete';

export interface ContentCrumb {
  id: number;
  name: string;
  path: string;
}

export interface LastEditor {
  /** null: the system (scheduled publishing). */
  id: number | null;
  name: string;
}

export interface FolderRow {
  /** 0 for the Authors folder, which is not a folder record (`virtual`). */
  id: number;
  name: string;
  slug: string | null;
  path: string | null;
  updatedAt: string;
  /** Bytes of content of the pages in it and its subfolders; absent for the Authors folder. */
  size?: number;
  lastEditor: LastEditor | null;
  /** The Authors folder: the site's authors, listed as a folder (no record of its own). */
  virtual?: true;
}

export interface PageRow {
  id: number;
  name: string;
  slug: string | null;
  path: string | null;
  template: string;
  status: ContentStatus;
  updatedAt: string;
  /** Bytes of content of its latest version; absent for authors and pages not yet measured. */
  size?: number | null;
  lastEditor: LastEditor | null;
  /** An author, in the Authors folder (pages leave it out). */
  collection?: 'authors';
}

/** GET /api/studio/content */
export interface ContentList {
  /** null at the top level and for site-wide results. */
  folder: ContentCrumb | null;
  /** From the top level down to the folder (excluded). */
  crumbs: ContentCrumb[];
  siteWide: boolean;
  folders: FolderRow[];
  pages: PageRow[];
  totalPages: number;
}

/** GET /api/studio/content-filters */
export interface ContentFilters {
  authors: { id: number; name: string }[];
  editors: { id: number; name: string }[];
}

/** What the list shows; everything optional except the site. */
export interface ContentParams {
  folder?: string | null;
  q?: string | null;
  template?: string | null;
  status?: ContentStatus | null;
  author?: number | null;
  editor?: number | null;
  ids?: number[] | null;
  sort?: ContentSort | null;
  /** Every page of the site, flat. */
  all?: boolean;
  offset?: number;
}

export interface ContentItem {
  collection: 'pages' | 'folders' | 'authors';
  id: number;
}

/** One document's outcome of POST /api/studio/content-action. */
export type ContentActionResult = ContentItem &
  ({ ok: true; note?: string } | { ok: false; message: string });
