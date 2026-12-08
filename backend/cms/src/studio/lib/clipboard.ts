import type { StudioField, StudioSchema } from '@adstia/sdk';

import { cannotAdd } from '@/studio/lib/lists';

/**
 * Copy and paste blocks between pages (studio-admin.md §18): one block at a time, kept in the
 * browser (localStorage), so it works across pages, tabs and reloads. A block pastes only on a
 * page of the site it was copied from (media and links are the site's own), and only where its
 * type is allowed.
 */

type Data = Record<string, unknown>;

const KEY = 'adstia-studio:block-clipboard';
/** Same-tab listeners: the `storage` event only reaches other tabs. */
const EVENT = 'adstia-studio:block-clipboard';

export interface CopiedBlock {
  v: 1;
  siteId: number;
  /** The block's data as it was copied; pasting gives it fresh row ids. */
  block: Data & { blockType: string };
  /** Where it came from, for the paste button ("from Accident Forgiveness"). */
  from: string;
  at: number;
}

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A stored value read back, or null when it is not a copied block. Pure. */
export function parseCopied(raw: string | null): CopiedBlock | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (
      isRecord(value) &&
      value.v === 1 &&
      typeof value.siteId === 'number' &&
      isRecord(value.block) &&
      typeof value.block.blockType === 'string' &&
      typeof value.from === 'string' &&
      typeof value.at === 'number'
    ) {
      return value as unknown as CopiedBlock;
    }
  } catch {
    // Not ours, or damaged: as if nothing were copied.
  }
  return null;
}

export function readCopied(): CopiedBlock | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseCopied(window.localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** Keeps `block` as the copied block; false when the browser refuses (storage full or off). */
export function writeCopied(entry: Omit<CopiedBlock, 'v' | 'at'>): boolean {
  try {
    const value: CopiedBlock = { v: 1, at: Date.now(), ...entry };
    window.localStorage.setItem(KEY, JSON.stringify(value));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

/** Calls `listener` whenever the copied block changes, in this tab or another. */
export function onCopiedChange(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener(EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}

/**
 * Why the copied block cannot be pasted into `list` (a blocks field holding `length` rows) on a
 * page of `siteId`; null when it can. Pure.
 */
export function pasteProblem(
  schema: StudioSchema,
  copied: CopiedBlock | null,
  place: { siteId: number; list: StudioField; length: number },
): string | null {
  if (!copied) return 'Nothing copied yet: use Copy (⌘C) on a block first.';
  const label = schema.blocks[copied.block.blockType]?.labels.singular;
  if (!label) return 'The copied block no longer exists.';
  if (copied.siteId !== place.siteId) {
    return `${label} was copied on another site: blocks paste only within their own site.`;
  }
  if (place.list.type !== 'blocks' || !place.list.blocks?.includes(copied.block.blockType)) {
    return `${label} cannot go here.`;
  }
  return cannotAdd(place.list, place.length) || null;
}
