import 'server-only';

import type { StudioCms } from '@/studio/lib/cms';

import { buildContext, guideFor, type KnowledgeFolder, type KnowledgeGuide } from './context';
import type { AiContext } from './types';
import { env } from '@/env';

/**
 * Loads what the AI should know for a request (studio-ai-knowledge.md §4), with the editor's
 * own access: a site's writing guide, its topic guides and its folders.
 */

const idOf = (value: unknown): number | null => {
  const id = typeof value === 'object' && value !== null ? (value as { id?: unknown }).id : value;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : null;
};

/** A site's topic guides and folders (for the brief's Topic select and for guideFor). */
export async function siteKnowledge(cms: StudioCms, siteId: number) {
  const [guideDocs, folderDocs, settingsDocs] = await Promise.all([
    cms.findDocuments('ai-guides', {
      where: { site: { equals: siteId } },
      select: ['name', 'instructions', 'folders'],
      sort: 'name',
      limit: 500,
    }),
    cms.findDocuments('folders', {
      where: { site: { equals: siteId } },
      select: ['parent'],
      limit: 5000,
    }),
    cms.findDocuments('site-settings', {
      where: { site: { equals: siteId } },
      select: ['ai'],
      limit: 1,
    }),
  ]);
  const guides: KnowledgeGuide[] = guideDocs.map((doc) => ({
    id: Number(doc.id),
    name: String(doc.name ?? ''),
    instructions: String(doc.instructions ?? ''),
    folders: (Array.isArray(doc.folders) ? doc.folders : [])
      .map(idOf)
      .filter((id): id is number => id !== null),
  }));
  const folders: KnowledgeFolder[] = folderDocs.map((doc) => ({
    id: Number(doc.id),
    parent: idOf(doc.parent),
  }));
  const ai = settingsDocs[0]?.ai as { writingGuide?: string | null } | undefined;
  return { guides, folders, writingGuide: ai?.writingGuide ?? '' };
}

/** The context for a request on a site: its writing guide, and the topic guide that applies. */
export async function aiContextFor(
  cms: StudioCms,
  siteId: number,
  target: { guide?: number | null; folder?: number | null },
): Promise<AiContext> {
  const knowledge = await siteKnowledge(cms, siteId);
  return buildContext(
    {
      writingGuide: knowledge.writingGuide,
      guide: guideFor(knowledge.guides, knowledge.folders, target),
    },
    env.AI_CONTEXT_CHARS,
  );
}

/**
 * The context for a request about a document the editor has open (✨, the AI tab): read with
 * the editor's access; none when it cannot be read.
 */
export async function aiContextForDoc(
  cms: StudioCms,
  doc: { collection: 'pages' | 'authors'; id: number } | null | undefined,
): Promise<AiContext | undefined> {
  if (!doc || !Number.isSafeInteger(doc.id) || doc.id <= 0) return undefined;
  if (doc.collection !== 'pages' && doc.collection !== 'authors') return undefined;
  const values = (await cms.page({ collection: doc.collection, id: doc.id })) as Record<
    string,
    unknown
  > | null;
  const site = idOf(values?.site);
  if (!values || !site) return undefined;
  return aiContextFor(cms, site, {
    guide: idOf(values.aiGuide),
    folder: idOf(values.folder),
  });
}
