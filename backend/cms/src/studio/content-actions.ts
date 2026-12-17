'use server';

import type {
  ContentAction,
  ContentActionResult,
  ContentItem,
  ContentParams,
  PageRow,
} from '@adstia/sdk';

import { actionEditor } from '@/studio/lib/cms';
import { resolveContentType } from '@/studio/lib/pageTypes';
import { typedSlug } from '@/studio/lib/new-page-slug';
import {
  createFromTemplate,
  duplicateFolder,
  duplicatePage,
  type DuplicateResult,
} from '@/studio/lib/duplicate';
import { renameAuthor, renameFolder, renamePage, type RenameResult } from '@/studio/lib/rename';
import { SIGNED_OUT, UNREACHABLE, positiveId } from '@/studio/lib/action-result';

/**
 * Server actions of the content list (studio-admin.md §5, §12). Each one runs with the editor's
 * own session; the CMS checks access again, so these only shape the requests.
 */

/** The next 50 pages of the same view. */
export async function loadMorePages(
  siteId: number,
  params: ContentParams,
  offset: number,
): Promise<{ ok: true; pages: PageRow[] } | { ok: false; message: string }> {
  if (!positiveId(siteId) || !Number.isSafeInteger(offset) || offset < 0) {
    return { ok: false, message: 'Bad request.' };
  }
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  try {
    const list = await cms.content(siteId, { ...params, offset });
    return list ? { ok: true, pages: list.pages } : { ok: false, message: 'Not found.' };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}

/** Publish, unpublish, move or delete; the outcome of each document. */
export async function runContentAction(
  siteId: number,
  action: ContentAction,
  items: ContentItem[],
  folder: number | null,
): Promise<{ ok: true; results: ContentActionResult[] } | { ok: false; message: string }> {
  if (!positiveId(siteId) || !Array.isArray(items) || items.length === 0) {
    return { ok: false, message: 'Nothing selected.' };
  }
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  try {
    return { ok: true, results: await cms.contentAction(siteId, action, items, folder) };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}

export type CreateResult =
  | { ok: true; id: number }
  | { ok: false; message: string; fieldErrors: { path: string; message: string }[] };

/**
 * A new page, as a draft, in a folder (or at the top level): blank, or a copy of a page marked
 * "Use as a template" of the same content type on the same site (studio-admin.md §17).
 */
export async function createPage(input: {
  siteId: number;
  name: string;
  /** The address's last part; empty or left out: made from the name (hooks/paths.ts). */
  slug?: string | null;
  template: string;
  folder: number | null;
  /** The template page to start from; null or left out for a blank page. */
  from?: number | null;
}): Promise<CreateResult> {
  const name = String(input.name ?? '').trim();
  if (!name) return { ok: false, message: 'Give the page a name.', fieldErrors: [] };
  const typed = typedSlug(input.slug);
  if (!typed.ok) {
    return {
      ok: false,
      message: typed.message,
      fieldErrors: [{ path: 'slug', message: typed.message }],
    };
  }
  const { slug } = typed;
  if (!positiveId(input.siteId)) return { ok: false, message: 'Bad request.', fieldErrors: [] };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT, fieldErrors: [] };
  try {
    // The content type is one of the site's page types (dynamic-pages.md §7).
    const type = await resolveContentType(cms, input.siteId, input.template);
    if (!type) {
      const message = 'Pick a content type.';
      return { ok: false, message, fieldErrors: [{ path: 'template', message }] };
    }
    const template = String(type.id);
    // A site has one homepage (New page no longer offers its type once it exists).
    if (type.homepage) {
      const existing = await cms.findDocuments('pages', {
        where: { and: [{ site: { equals: input.siteId } }, { pageType: { equals: type.id } }] },
        select: ['id'],
        limit: 1,
      });
      if (existing.length) {
        const message = 'This site already has a home page. Pick another content type.';
        return { ok: false, message, fieldErrors: [{ path: 'template', message }] };
      }
    }
    const folder = positiveId(input.folder) ? input.folder : null;
    if (input.from !== undefined && input.from !== null) {
      if (!positiveId(input.from)) return { ok: false, message: 'Bad request.', fieldErrors: [] };
      return await createFromTemplate(cms, {
        siteId: input.siteId,
        from: input.from,
        name,
        slug,
        template,
        folder,
      });
    }
    const result = await cms.create<{ id: number }>(
      'pages',
      { site: input.siteId, name, slug, pageType: type.id, folder },
      { draft: true },
    );
    if (result.ok) return { ok: true, id: result.doc.id };
    return {
      ok: false,
      message: result.status === 403 ? 'You may not create pages on this site.' : result.message,
      fieldErrors: result.fieldErrors,
    };
  } catch {
    return { ok: false, message: UNREACHABLE, fieldErrors: [] };
  }
}

/** A new author (the Authors folder's Create new), as a draft; the editor opens it next. */
export async function createAuthor(input: { siteId: number; name: string }): Promise<CreateResult> {
  const name = String(input.name ?? '').trim();
  if (!name) return { ok: false, message: 'Give the author a name.', fieldErrors: [] };
  if (!positiveId(input.siteId)) return { ok: false, message: 'Bad request.', fieldErrors: [] };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT, fieldErrors: [] };
  try {
    const result = await cms.create<{ id: number }>(
      'authors',
      { site: input.siteId, name },
      { draft: true },
    );
    if (result.ok) return { ok: true, id: result.doc.id };
    return {
      ok: false,
      message: result.status === 403 ? 'You may not create authors on this site.' : result.message,
      fieldErrors: result.fieldErrors,
    };
  } catch {
    return { ok: false, message: UNREACHABLE, fieldErrors: [] };
  }
}

/** A new folder inside another (or at the top level). */
export async function createFolder(input: {
  siteId: number;
  name: string;
  parent: number | null;
}): Promise<CreateResult & { path?: string }> {
  const name = String(input.name ?? '').trim();
  if (!name) return { ok: false, message: 'Give the folder a name.', fieldErrors: [] };
  if (!positiveId(input.siteId)) return { ok: false, message: 'Bad request.', fieldErrors: [] };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT, fieldErrors: [] };
  try {
    const result = await cms.create<{ id: number; path: string }>('folders', {
      site: input.siteId,
      name,
      parent: positiveId(input.parent) ? input.parent : null,
    });
    if (result.ok) return { ok: true, id: result.doc.id, path: result.doc.path };
    return {
      ok: false,
      message: result.status === 403 ? 'You may not create folders on this site.' : result.message,
      fieldErrors: result.fieldErrors,
    };
  } catch {
    return { ok: false, message: UNREACHABLE, fieldErrors: [] };
  }
}

/**
 * Duplicate (studio-admin.md §16): one page, or one folder with everything in it, copied as
 * drafts under a new name and address.
 */
export async function duplicateItem(input: {
  siteId: number;
  item: { collection: 'pages' | 'folders'; id: number };
  name: string;
  slug: string;
  folder: number | null;
}): Promise<DuplicateResult> {
  const name = String(input.name ?? '').trim();
  const slug = String(input.slug ?? '').trim();
  if (!name) {
    const message = 'Give the copy a name.';
    return { ok: false, message, fieldErrors: [{ path: 'name', message }] };
  }
  const collection = input.item?.collection;
  if (
    !positiveId(input.siteId) ||
    !positiveId(input.item?.id) ||
    (collection !== 'pages' && collection !== 'folders') ||
    (input.folder !== null && !positiveId(input.folder))
  ) {
    return { ok: false, message: 'Bad request.', fieldErrors: [] };
  }
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT, fieldErrors: [] };
  const copy = collection === 'pages' ? duplicatePage : duplicateFolder;
  try {
    return await copy(cms, input.siteId, input.item.id, { name, slug, folder: input.folder });
  } catch {
    return { ok: false, message: UNREACHABLE, fieldErrors: [] };
  }
}

/**
 * Rename (studio-admin.md §29): one page's, author's or folder's name and slug. A new slug moves it, and
 * what is inside a folder, to a new address.
 */
export async function renameItem(input: {
  siteId: number;
  item: { collection: 'pages' | 'authors' | 'folders'; id: number };
  name: string;
  slug: string;
}): Promise<RenameResult> {
  const name = String(input.name ?? '').trim();
  const slug = String(input.slug ?? '').trim();
  if (!name) {
    const message = 'Give it a name.';
    return { ok: false, message, fieldErrors: [{ path: 'name', message }] };
  }
  const collection = input.item?.collection;
  if (
    !positiveId(input.siteId) ||
    !positiveId(input.item?.id) ||
    (collection !== 'pages' && collection !== 'authors' && collection !== 'folders')
  ) {
    return { ok: false, message: 'Bad request.', fieldErrors: [] };
  }
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT, fieldErrors: [] };
  const rename =
    collection === 'pages' ? renamePage : collection === 'authors' ? renameAuthor : renameFolder;
  try {
    return await rename(cms, input.siteId, input.item.id, { name, slug });
  } catch {
    return { ok: false, message: UNREACHABLE, fieldErrors: [] };
  }
}
