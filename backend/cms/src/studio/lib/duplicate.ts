import type { FieldError } from '@adstia/sdk';

import { contentTypeOf, resolveContentType } from './pageTypes';
import type { StudioCms } from './local';

/**
 * Duplicate in the content list (studio-admin.md §16): one page, or one folder with everything
 * inside it, copied to a folder of the same site. Copies are drafts and are made with the
 * editor's own access, one document at a time; a folder copy that fails part way keeps what was
 * copied and says what was not.
 */

/** The most pages one folder copy may hold: a copy is made one page at a time. */
export const MAX_PAGES_PER_COPY = 300;

export interface DuplicateInput {
  name: string;
  slug: string;
  /** The folder the copy goes into; null for the top level. */
  folder: number | null;
}

export type DuplicateResult =
  | {
      ok: true;
      id: number;
      path: string | null;
      /** A folder copy: what was copied, and the names of what could not be. */
      copied?: { folders: number; pages: number };
      failed?: { name: string; message: string }[];
    }
  | { ok: false; message: string; fieldErrors: FieldError[] };

const refused = (message: string, fieldErrors: FieldError[] = []): DuplicateResult => ({
  ok: false,
  message,
  fieldErrors,
});

interface FolderDoc {
  id: number;
  name: string;
  slug: string | null;
  parent: number | null;
  path: string | null;
}

const idOf = (value: unknown): number | null =>
  typeof value === 'number'
    ? value
    : value && typeof value === 'object' && typeof (value as { id?: unknown }).id === 'number'
      ? (value as { id: number }).id
      : null;

/**
 * The folder and every folder under it, parents before their children (so each copy's parent
 * exists when it is made). Pure.
 */
export function folderTree(folders: readonly FolderDoc[], rootId: number): FolderDoc[] {
  const root = folders.find((folder) => folder.id === rootId);
  if (!root) return [];
  const children = new Map<number, FolderDoc[]>();
  for (const folder of folders) {
    if (folder.parent === null) continue;
    children.set(folder.parent, [...(children.get(folder.parent) ?? []), folder]);
  }
  const ordered: FolderDoc[] = [];
  const queue = [root];
  const seen = new Set<number>();
  while (queue.length) {
    const folder = queue.shift()!;
    if (seen.has(folder.id)) continue;
    seen.add(folder.id);
    ordered.push(folder);
    queue.push(...(children.get(folder.id) ?? []));
  }
  return ordered;
}

/** A copy of one page, as a draft, under a new name and address. */
export async function duplicatePage(
  cms: StudioCms,
  siteId: number,
  id: number,
  input: DuplicateInput,
): Promise<DuplicateResult> {
  const [page] = await cms.findDocuments('pages', {
    where: { and: [{ id: { equals: id } }, { site: { equals: siteId } }] },
    select: ['pageType'],
    limit: 1,
  });
  if (!page) return refused('This page can no longer be found.');
  if ((await resolveContentType(cms, siteId, contentTypeOf(page.pageType)))?.homepage) {
    return refused('A site has one home page, so it cannot be duplicated.');
  }
  const result = await cms.duplicate<{ id: number; path: string | null }>('pages', id, {
    name: input.name,
    slug: input.slug,
    folder: input.folder,
  });
  if (!result.ok) {
    return refused(
      result.status === 403 ? 'You may not create pages on this site.' : result.message,
      result.fieldErrors,
    );
  }
  return { ok: true, id: result.doc.id, path: result.doc.path ?? null };
}

/**
 * A copy of a folder, its subfolders and their pages, under a new name and address. Inside the
 * copy, everything keeps its name and slug: the new folder's path keeps the addresses apart.
 */
export async function duplicateFolder(
  cms: StudioCms,
  siteId: number,
  id: number,
  input: DuplicateInput,
): Promise<DuplicateResult> {
  const folders = (
    await cms.findDocuments('folders', {
      where: { site: { equals: siteId } },
      select: ['name', 'slug', 'parent', 'path'],
      limit: 5000,
    })
  ).map((doc): FolderDoc => ({
    id: Number(doc.id),
    name: String(doc.name ?? ''),
    slug: typeof doc.slug === 'string' ? doc.slug : null,
    parent: idOf(doc.parent),
    path: typeof doc.path === 'string' ? doc.path : null,
  }));
  const tree = folderTree(folders, id);
  if (!tree.length) return refused('This folder can no longer be found.');
  if (input.folder !== null && tree.some((folder) => folder.id === input.folder)) {
    const message = 'A folder cannot be copied into itself or a folder inside it.';
    return refused(message, [{ path: 'folder', message }]);
  }

  const pages = (
    await cms.findDocuments('pages', {
      where: {
        and: [{ site: { equals: siteId } }, { folder: { in: tree.map((folder) => folder.id) } }],
      },
      select: ['name', 'slug', 'folder'],
      limit: MAX_PAGES_PER_COPY + 1,
    })
  ).map((doc) => ({
    id: Number(doc.id),
    name: String(doc.name ?? ''),
    slug: typeof doc.slug === 'string' ? doc.slug : null,
    folder: idOf(doc.folder),
  }));
  if (pages.length > MAX_PAGES_PER_COPY) {
    return refused(
      `This folder holds more than ${MAX_PAGES_PER_COPY} pages: copy its subfolders one by one.`,
    );
  }

  // The folder itself: refusals here (a taken address, no access) are the dialog's to show.
  const [root, ...subfolders] = tree;
  const made = await cms.duplicate<{ id: number; path: string | null }>('folders', root!.id, {
    name: input.name,
    slug: input.slug,
    parent: input.folder,
  });
  if (!made.ok) {
    return refused(
      made.status === 403 ? 'You may not create folders on this site.' : made.message,
      made.fieldErrors,
    );
  }

  const copyOf = new Map<number, number>([[root!.id, made.doc.id]]);
  const failed: { name: string; message: string }[] = [];
  let copiedFolders = 1;
  for (const folder of subfolders) {
    const parent = folder.parent === null ? undefined : copyOf.get(folder.parent);
    if (parent === undefined) {
      failed.push({ name: folder.name, message: 'its parent folder was not copied.' });
      continue;
    }
    const copy = await cms.duplicate<{ id: number }>('folders', folder.id, {
      name: folder.name,
      slug: folder.slug,
      parent,
    });
    if (copy.ok) {
      copyOf.set(folder.id, copy.doc.id);
      copiedFolders += 1;
    } else {
      failed.push({ name: folder.name, message: copy.message });
    }
  }

  let copiedPages = 0;
  for (const page of pages) {
    const folder = page.folder === null ? undefined : copyOf.get(page.folder);
    if (folder === undefined) {
      failed.push({ name: page.name, message: 'its folder was not copied.' });
      continue;
    }
    const copy = await cms.duplicate('pages', page.id, {
      name: page.name,
      slug: page.slug,
      folder,
    });
    if (copy.ok) copiedPages += 1;
    else failed.push({ name: page.name, message: copy.message });
  }

  return {
    ok: true,
    id: made.doc.id,
    path: made.doc.path ?? null,
    copied: { folders: copiedFolders, pages: copiedPages },
    failed,
  };
}

/**
 * New page → Start from (studio-admin.md §17): a draft copy of a page marked "Use as a
 * template", under a new name, with its address made from that name. The template must be on
 * the same site and of the same content type (the content fields differ between types).
 */
export async function createFromTemplate(
  cms: StudioCms,
  input: {
    siteId: number;
    from: number;
    name: string;
    /** The copy's slug; null or left out: made from the name. */
    slug?: string | null;
    template: string;
    folder: number | null;
    /** Fields to set in the copy instead of the template's (AI fill: the rewritten texts). */
    data?: Record<string, unknown>;
  },
): Promise<{ ok: true; id: number } | { ok: false; message: string; fieldErrors: FieldError[] }> {
  const [page] = await cms.findDocuments('pages', {
    where: { and: [{ id: { equals: input.from } }, { site: { equals: input.siteId } }] },
    select: ['pageType', 'isTemplate'],
    limit: 1,
  });
  if (!page || page.isTemplate !== true) {
    const message = 'This template can no longer be found. Pick another, or start blank.';
    return { ok: false, message, fieldErrors: [{ path: 'from', message }] };
  }
  const type = await resolveContentType(cms, input.siteId, input.template);
  if (!type || contentTypeOf(page.pageType) !== String(type.id)) {
    const message = 'This template is of another content type.';
    return { ok: false, message, fieldErrors: [{ path: 'from', message }] };
  }
  const result = await cms.duplicate<{ id: number }>('pages', input.from, {
    ...input.data,
    name: input.name,
    // Empty: the path hook makes it from the name, as for a blank page.
    slug: input.slug ?? null,
    folder: input.folder,
  });
  if (!result.ok) {
    return {
      ok: false,
      message: result.status === 403 ? 'You may not create pages on this site.' : result.message,
      fieldErrors: result.fieldErrors,
    };
  }
  return { ok: true, id: result.doc.id };
}
