'use server';

import { actionEditor } from '@/studio/lib/cms';
import type { CopiedThing } from '@/studio/lib/clipboard';
import { thingOfSaved, type SavedSectionRow } from '@/studio/lib/saved';
import {
  failure,
  positiveId,
  SIGNED_OUT,
  UNREACHABLE,
  type ActionResult,
} from '@/studio/lib/action-result';

/**
 * Saved sections (studio-admin.md §19.2): server actions of the editor and the Block library.
 * Each runs with the editor's own session; the CMS checks access again.
 */

/** The site's saved sections (no data); an empty list when they cannot be read. */
export async function listSavedSections(siteId: number): Promise<SavedSectionRow[]> {
  if (!positiveId(siteId)) return [];
  const cms = await actionEditor();
  if (!cms) return [];
  try {
    return (await cms.savedSections(siteId)) ?? [];
  } catch {
    return [];
  }
}

/** The block or row a saved section holds, to insert a copy of it. */
export async function savedSectionThing(id: number): Promise<ActionResult<{ thing: CopiedThing }>> {
  if (!positiveId(id)) return failure('Bad request.');
  const cms = await actionEditor();
  if (!cms) return failure(SIGNED_OUT);
  try {
    const doc = await cms.savedSectionData(id);
    const thing = doc && thingOfSaved(doc, doc.data);
    return thing ? { ok: true, thing } : failure('This saved section can no longer be found.');
  } catch {
    return failure(UNREACHABLE);
  }
}

/** Saves a block or a row under a name, for the site's team. */
export async function saveSection(input: {
  siteId: number;
  name: string;
  summary: string;
  thing: CopiedThing;
}): Promise<ActionResult<{ id: number }>> {
  const name = String(input.name ?? '').trim();
  if (!name) {
    const message = 'Give the section a name.';
    return failure(message, [{ path: 'name', message }]);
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
  if (!positiveId(input.siteId) || !data || !(data.blockType || data.listShape)) {
    return failure('Bad request.');
  }
  const cms = await actionEditor();
  if (!cms) return failure(SIGNED_OUT);
  try {
    const result = await cms.saveSection(input.siteId, {
      ...data,
      name,
      summary: String(input.summary ?? '').slice(0, 200),
    });
    if (result.ok) return { ok: true, id: result.doc.id };
    return failure(
      result.status === 403 ? 'You may not save sections on this site.' : result.message,
      result.fieldErrors,
    );
  } catch {
    return failure(UNREACHABLE);
  }
}

export async function renameSavedSection(id: number, name: string): Promise<ActionResult> {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) {
    const message = 'Give the section a name.';
    return failure(message, [{ path: 'name', message }]);
  }
  if (!positiveId(id)) return failure('Bad request.');
  const cms = await actionEditor();
  if (!cms) return failure(SIGNED_OUT);
  try {
    const result = await cms.renameSection(id, trimmed);
    if (result.ok) return { ok: true };
    return failure(
      result.status === 403 ? 'You may not rename this section.' : result.message,
      result.fieldErrors,
    );
  } catch {
    return failure(UNREACHABLE);
  }
}

export async function deleteSavedSection(id: number): Promise<ActionResult> {
  if (!positiveId(id)) return failure('Bad request.');
  const cms = await actionEditor();
  if (!cms) return failure(SIGNED_OUT);
  try {
    const result = await cms.deleteSection(id);
    if (result.ok) return { ok: true };
    return failure(
      result.status === 403 || result.status === 404
        ? 'Only a site admin, or whoever saved it, may delete this section.'
        : result.message,
    );
  } catch {
    return failure(UNREACHABLE);
  }
}
