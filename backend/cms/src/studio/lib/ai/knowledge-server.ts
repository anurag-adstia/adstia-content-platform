import 'server-only';

import type { StudioCms } from '@/studio/lib/cms';

import {
  buildContext,
  guideFor,
  pickExtracts,
  type DocumentExtract,
  type KnowledgeFolder,
  type KnowledgeGuide,
} from './context';
import { exampleText } from './example';
import type { AiContext, AiContextBlock } from './types';

/** Characters of one example page sent (§4.3). */
const EXAMPLE_MAX = 6000;
import { env } from '@/env';

/**
 * Loads what the AI should know for a request (studio-ai-knowledge.md §4), with the editor's
 * own access: a site's writing guide, its topic guides and its folders.
 */

const idOf = (value: unknown): number | null => {
  const id = typeof value === 'object' && value !== null ? (value as { id?: unknown }).id : value;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : null;
};

const idsOf = (value: unknown): number[] =>
  (Array.isArray(value) ? value : []).map(idOf).filter((id): id is number => id !== null);

/**
 * The guide's example pages as reference blocks (§4.3): their latest text, read with the
 * editor's access, in the guide's order. `except`: the page being edited is no example of itself.
 */
async function examplesOf(
  cms: StudioCms,
  siteId: number,
  guide: KnowledgeGuide | null,
  except?: number,
): Promise<AiContextBlock[]> {
  const ids = (guide?.examples ?? []).filter((id) => id !== except);
  if (!ids.length) return [];
  const docs = await cms.findDocuments('pages', {
    where: { and: [{ id: { in: ids } }, { site: { equals: siteId } }] },
    limit: ids.length,
  });
  const byId = new Map(docs.map((doc) => [Number(doc.id), doc]));
  return ids.flatMap((id) => {
    const doc = byId.get(id);
    const text = doc ? exampleText(doc, EXAMPLE_MAX) : '';
    return text
      ? [{ kind: 'reference' as const, label: `Example page: ${String(doc!.name ?? id)}`, text }]
      : [];
  });
}

/** A site's topic guides and folders (for the brief's Topic select and for guideFor). */
export async function siteKnowledge(cms: StudioCms, siteId: number) {
  const [guideDocs, folderDocs, settingsDocs] = await Promise.all([
    cms.findDocuments('ai-guides', {
      where: { site: { equals: siteId } },
      select: ['name', 'instructions', 'folders', 'examples', 'template', 'documents'],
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
    folders: idsOf(doc.folders),
    examples: idsOf(doc.examples),
    template: idOf(doc.template),
    documents: idsOf(doc.documents),
  }));
  const folders: KnowledgeFolder[] = folderDocs.map((doc) => ({
    id: Number(doc.id),
    parent: idOf(doc.parent),
  }));
  const ai = settingsDocs[0]?.ai as { writingGuide?: string | null } | undefined;
  return { guides, folders, writingGuide: ai?.writingGuide ?? '' };
}

/**
 * The topic's documents' extracts that fit in `budget` (§4.4): all of them when they fit, else
 * the best matches for `query`. Documents without text are left out.
 */
async function extractsOf(
  cms: StudioCms,
  siteId: number,
  guide: KnowledgeGuide | null,
  query: string,
  budget: number,
): Promise<AiContextBlock[]> {
  const ids = guide?.documents ?? [];
  if (!ids.length || budget < 500) return [];
  const docs = await cms.findDocuments('ai-documents', {
    where: {
      and: [{ id: { in: ids } }, { site: { equals: siteId } }, { status: { equals: 'ready' } }],
    },
    select: ['title', 'filename', 'chunks'],
    limit: ids.length,
  });
  const byId = new Map(docs.map((doc) => [Number(doc.id), doc]));
  const extracts: DocumentExtract[] = ids.flatMap((id) => {
    const doc = byId.get(id);
    if (!doc || !Array.isArray(doc.chunks)) return [];
    const document = String(doc.title || doc.filename || `Document ${id}`);
    return (doc.chunks as unknown[]).flatMap((chunk) => {
      const { page, text } = (chunk ?? {}) as { page?: unknown; text?: unknown };
      return typeof text === 'string' && text.trim()
        ? [{ document, page: typeof page === 'number' ? page : 1, text }]
        : [];
    });
  });
  return pickExtracts(extracts, query, budget);
}

const sizeOf = (blocks: AiContextBlock[]) =>
  blocks.reduce((sum, block) => sum + block.text.length, 0);

/**
 * The context for a request on a site: its writing guide, the topic guide that applies, with
 * `examples` (New page with AI, the AI tab; not ✨) the topic's example pages, and with a
 * `query` (what the request is about) the best extracts of the topic's documents.
 */
export async function aiContextFor(
  cms: StudioCms,
  siteId: number,
  target: { guide?: number | null; folder?: number | null; page?: number },
  options: { examples?: boolean; query?: string } = {},
): Promise<AiContext> {
  const knowledge = await siteKnowledge(cms, siteId);
  const guide = guideFor(knowledge.guides, knowledge.folders, target);
  const examples = options.examples ? await examplesOf(cms, siteId, guide, target.page) : [];
  const budget = env.AI_CONTEXT_CHARS;
  const taken =
    knowledge.writingGuide.trim().length +
    (guide?.instructions.trim().length ?? 0) +
    sizeOf(examples);
  const extracts = options.query?.trim()
    ? await extractsOf(cms, siteId, guide, options.query, budget - taken)
    : [];
  return buildContext(
    { writingGuide: knowledge.writingGuide, guide, reference: [...examples, ...extracts] },
    budget,
  );
}

/**
 * The context for a request about a document the editor has open (✨, the AI tab): read with
 * the editor's access; none when it cannot be read.
 */
export async function aiContextForDoc(
  cms: StudioCms,
  doc: { collection: 'pages' | 'authors'; id: number } | null | undefined,
  options: { examples?: boolean; query?: string } = {},
): Promise<AiContext | undefined> {
  if (!doc || !Number.isSafeInteger(doc.id) || doc.id <= 0) return undefined;
  if (doc.collection !== 'pages' && doc.collection !== 'authors') return undefined;
  const values = (await cms.page({ collection: doc.collection, id: doc.id })) as Record<
    string,
    unknown
  > | null;
  const site = idOf(values?.site);
  if (!values || !site) return undefined;
  return aiContextFor(
    cms,
    site,
    {
      guide: idOf(values.aiGuide),
      folder: idOf(values.folder),
      page: doc.collection === 'pages' ? doc.id : undefined,
    },
    options,
  );
}
