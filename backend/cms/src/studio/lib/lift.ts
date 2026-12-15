import { isContentBlockSlug } from '@adstia/blocks';
import type { StudioSchema } from '@adstia/sdk';

import { addableBlocks } from '@/studio/lib/lists';
import { listFieldAt } from '@/studio/lib/tree';
import { getIn } from '@/studio/lib/values';

/**
 * Move to Page sections: a block of an Article body's section group goes into the page's own
 * sections (`body`), where Content Sections, Carrier Cards and Sources show in the article
 * layout of their own. It goes just after its Article body, after any content blocks already
 * there, so blocks moved one by one keep their order.
 */

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** An Article body group's blocks: "body.<article body>.groups.<group>.contentSection". */
const GROUP_BLOCKS = /^body\.(\d+)\.groups\.(\d+)\.contentSection$/;

export type LiftPlace =
  /** Where the block goes in `body`, and the ids that find its old place again (Undo). */
  | { ok: true; at: number; blockType: string; articleId: string; groupId: string }
  | { ok: false; reason: string };

/**
 * Where the block at `index` of `listPath` would go in the page's sections, or why it cannot
 * go; null when the menu does not offer the move (the list is not an Article body group's).
 */
export function liftPlace(
  schema: StudioSchema,
  doc: Data,
  listPath: string,
  index: number,
): LiftPlace | null {
  const match = GROUP_BLOCKS.exec(listPath);
  if (!match) return null;
  const body = Array.isArray(doc.body) ? doc.body : [];
  const articleIndex = Number(match[1]);
  const article = body[articleIndex];
  if (!isRecord(article) || article.blockType !== 'articleBody') return null;
  const group = getIn(doc, `body.${articleIndex}.groups.${match[2]}`);
  const block = getIn(doc, `${listPath}.${index}`);
  if (!isRecord(group) || !isRecord(block) || typeof block.blockType !== 'string') return null;
  if (!isContentBlockSlug(block.blockType)) return null;
  const sections = listFieldAt(schema, doc, 'body');
  // What its page type allows (`addable`), not the blocks merely already there.
  if (!sections || !addableBlocks(sections).includes(block.blockType)) {
    return { ok: false, reason: 'This page type does not allow it in Page sections' };
  }
  if (typeof article.id !== 'string' || typeof group.id !== 'string') {
    return { ok: false, reason: 'Save the page first' };
  }
  let at = articleIndex + 1;
  while (at < body.length && isRecord(body[at]) && isContentBlockSlug(body[at].blockType)) at++;
  return { ok: true, at, blockType: block.blockType, articleId: article.id, groupId: group.id };
}

/** The path of an Article body group's blocks, found by ids (paths move), or null. */
export function groupBlocksPath(doc: Data, articleId: string, groupId: string): string | null {
  const body = Array.isArray(doc.body) ? doc.body : [];
  const articleIndex = body.findIndex((block) => isRecord(block) && block.id === articleId);
  const article = body[articleIndex];
  if (!isRecord(article) || !Array.isArray(article.groups)) return null;
  const groupIndex = article.groups.findIndex((group) => isRecord(group) && group.id === groupId);
  return groupIndex < 0 ? null : `body.${articleIndex}.groups.${groupIndex}.contentSection`;
}
