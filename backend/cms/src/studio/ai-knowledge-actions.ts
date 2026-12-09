'use server';

import type { FieldError } from '@adstia/sdk';

import { AI_GUIDE_EXAMPLES_MAX, AI_GUIDE_INSTRUCTIONS_MAX } from '@/collections/AiGuides';
import { actionEditor } from '@/studio/lib/cms';

/**
 * Settings → AI knowledge (studio-ai-knowledge.md §3.2, §7): AI topic guides. Payload's access
 * decides who may change them (site-admins and super-admins).
 */

export type AiTopicResult =
  { ok: true; id: number } | { ok: false; message: string; fieldErrors: FieldError[] };

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

const refused = (message: string, fieldErrors: FieldError[] = []): AiTopicResult => ({
  ok: false,
  message,
  fieldErrors,
});

const SIGNED_OUT = 'Your session has ended. Sign in again.';
const UNREACHABLE = 'The CMS cannot be reached. Try again.';

/** Creates (no `id`) or updates a topic guide of the site. */
export async function saveAiTopic(
  siteId: number,
  id: number | null,
  input: {
    name: string;
    instructions: string;
    folders: number[];
    examples?: number[];
    template?: number | null;
    documents?: number[];
  },
): Promise<AiTopicResult> {
  if (!positive(siteId) || (id !== null && !positive(id))) return refused('Bad request.');
  const name = String(input?.name ?? '').trim();
  if (!name) {
    return refused('Give the topic a name.', [{ path: 'name', message: 'Give the topic a name.' }]);
  }
  const instructions = String(input?.instructions ?? '').trim();
  if (instructions.length > AI_GUIDE_INSTRUCTIONS_MAX) {
    const message = `At most ${AI_GUIDE_INSTRUCTIONS_MAX.toLocaleString('en-US')} characters.`;
    return refused(message, [{ path: 'instructions', message }]);
  }
  const folders = [...new Set(Array.isArray(input?.folders) ? input.folders : [])].filter(positive);
  const examples = [...new Set(Array.isArray(input?.examples) ? input.examples : [])].filter(
    positive,
  );
  if (examples.length > AI_GUIDE_EXAMPLES_MAX) {
    const message = `Pick at most ${AI_GUIDE_EXAMPLES_MAX} example pages.`;
    return refused(message, [{ path: 'examples', message }]);
  }
  const documents = [...new Set(Array.isArray(input?.documents) ? input.documents : [])].filter(
    positive,
  );
  const cms = await actionEditor();
  if (!cms) return refused(SIGNED_OUT);
  try {
    const template = positive(input?.template) ? input.template : null;
    const result = await cms.saveAiGuide(siteId, id, {
      name,
      instructions,
      folders,
      examples,
      template,
      documents,
    });
    if (result.ok) return { ok: true, id: result.doc.id };
    return refused(
      result.status === 403 ? 'Only site admins can change AI topics.' : result.message,
      result.fieldErrors,
    );
  } catch {
    return refused(UNREACHABLE);
  }
}

export async function deleteAiTopic(id: number): Promise<AiTopicResult> {
  if (!positive(id)) return refused('Bad request.');
  const cms = await actionEditor();
  if (!cms) return refused(SIGNED_OUT);
  try {
    const result = await cms.deleteAiGuide(id);
    if (result.ok) return { ok: true, id };
    return refused(
      result.status === 403 ? 'Only site admins can delete AI topics.' : result.message,
    );
  } catch {
    return refused(UNREACHABLE);
  }
}

/** Deletes a reference document (§3.3); topics that listed it stop using it. */
export async function deleteAiDocument(id: number): Promise<AiTopicResult> {
  if (!positive(id)) return refused('Bad request.');
  const cms = await actionEditor();
  if (!cms) return refused(SIGNED_OUT);
  try {
    const result = await cms.deleteAiDocument(id);
    if (result.ok) return { ok: true, id };
    return refused(
      result.status === 403 ? 'Only site admins can delete documents.' : result.message,
    );
  } catch {
    return refused(UNREACHABLE);
  }
}
