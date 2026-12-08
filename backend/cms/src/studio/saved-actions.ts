'use server';

import type { FieldError } from '@adstia/sdk';

import { actionEditor } from '@/studio/lib/cms';
import type { CopiedThing } from '@/studio/lib/clipboard';
import { thingOfSaved, type SavedSectionRow } from '@/studio/lib/saved';

/**
 * Saved sections (studio-admin.md §19.2): server actions of the editor and the Block library.
 * Each runs with the editor's own session; the CMS checks access again.
 */

const SIGNED_OUT = 'Your session has ended. Sign in again.';
const UNREACHABLE = 'The CMS cannot be reached. Try again.';

type Result<T = object> =
  ({ ok: true } & T) | { ok: false; message: string; fieldErrors: FieldError[] };

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const failed = (message: string, fieldErrors: FieldError[] = []) =>
  ({ ok: false, message, fieldErrors }) as const;

/** The site's saved sections (no data); an empty list when they cannot be read. */
export async function listSavedSections(siteId: number): Promise<SavedSectionRow[]> {
  if (!positive(siteId)) return [];
  const cms = await actionEditor();
  if (!cms) return [];
  try {
    return (await cms.savedSections(siteId)) ?? [];
  } catch {
    return [];
  }
}

/** The block or row a saved section holds, to insert a copy of it. */
export async function savedSectionThing(id: number): Promise<Result<{ thing: CopiedThing }>> {
  if (!positive(id)) return failed('Bad request.');
  const cms = await actionEditor();
  if (!cms) return failed(SIGNED_OUT);
  try {
    const doc = await cms.savedSectionData(id);
    const thing = doc && thingOfSaved(doc, doc.data);
    return thing ? { ok: true, thing } : failed('This saved section can no longer be found.');
  } catch {
    return failed(UNREACHABLE);
  }
}

/** Saves a block or a row under a name, for the site's team. */
export async function saveSection(input: {
  siteId: number;
  name: string;
  summary: string;
  thing: CopiedThing;
}): Promise<Result<{ id: number }>> {
  const name = String(input.name ?? '').trim();
  if (!name) {
    const message = 'Give the section a name.';
    return failed(message, [{ path: 'name', message }]);
  }
  const thing = input.thing;
  const data =
    thing?.kind === 'block'
      ? {
          kind: 'block',
          blockType: String(thing.block?.blockType ?? ''),
          data: thing.block,
        }
      : thing?.kind === 'row'
        ? {
            kind: 'row',
            listShape: String(thing.shape ?? ''),
            listLabel: String(thing.label ?? ''),
            data: thing.row,
          }
        : null;
  if (!positive(input.siteId) || !data || !(data.blockType || data.listShape)) {
    return failed('Bad request.');
  }
  const cms = await actionEditor();
  if (!cms) return failed(SIGNED_OUT);
  try {
    const result = await cms.saveSection(input.siteId, {
      ...data,
      name,
      summary: String(input.summary ?? '').slice(0, 200),
    });
    if (result.ok) return { ok: true, id: result.doc.id };
    return failed(
      result.status === 403 ? 'You may not save sections on this site.' : result.message,
      result.fieldErrors,
    );
  } catch {
    return failed(UNREACHABLE);
  }
}

export async function renameSavedSection(id: number, name: string): Promise<Result> {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) {
    const message = 'Give the section a name.';
    return failed(message, [{ path: 'name', message }]);
  }
  if (!positive(id)) return failed('Bad request.');
  const cms = await actionEditor();
  if (!cms) return failed(SIGNED_OUT);
  try {
    const result = await cms.renameSection(id, trimmed);
    if (result.ok) return { ok: true };
    return failed(
      result.status === 403 ? 'You may not rename this section.' : result.message,
      result.fieldErrors,
    );
  } catch {
    return failed(UNREACHABLE);
  }
}

export async function deleteSavedSection(id: number): Promise<Result> {
  if (!positive(id)) return failed('Bad request.');
  const cms = await actionEditor();
  if (!cms) return failed(SIGNED_OUT);
  try {
    const result = await cms.deleteSection(id);
    if (result.ok) return { ok: true };
    return failed(
      result.status === 403 || result.status === 404
        ? 'Only a site admin, or whoever saved it, may delete this section.'
        : result.message,
    );
  } catch {
    return failed(UNREACHABLE);
  }
}
