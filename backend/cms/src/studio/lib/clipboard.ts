import type { StudioField, StudioSchema } from '@adstia/sdk';

import { addableBlocks, cannotAdd } from '@/studio/lib/lists';
import { blockLabel, dataFields } from '@/studio/lib/selection';

/**
 * Copy and paste between pages (studio-admin.md §18, §19.1): one block or one list row (a
 * Section group, a FAQ item…) at a time, kept in the browser (localStorage), so it works across
 * pages, tabs and reloads. It pastes only on a page of the site it was copied from (media and
 * links are the site's own), and only where it fits: a block where its type is allowed, a row
 * in a list of the same shape.
 */

type Data = Record<string, unknown>;

const KEY = 'adstia-studio:block-clipboard';
/** Same-tab listeners: the `storage` event only reaches other tabs. */
const EVENT = 'adstia-studio:block-clipboard';

/** A block, or a row of a list of rows (an array field). */
export type CopiedThing =
  | { kind: 'block'; block: Data & { blockType: string } }
  | {
      kind: 'row';
      row: Data;
      /** The shape of the list it came from (`listShape`): it pastes into lists of the same. */
      shape: string;
      /** What one row is called ("Section group"). */
      label: string;
    };

export type CopiedBlock = CopiedThing & {
  v: 2;
  siteId: number;
  /** Where it came from, for the paste button ("from Accident Forgiveness"). */
  from: string;
  at: number;
};

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A list's shape: its field names and types, all the way down (a blocks field by the blocks it
 * accepts). Two lists of the same shape hold the same kind of row. Pure.
 */
export function listShape(field: StudioField): string {
  // dataFields looks through rows, collapsibles and tabs (a named tab becomes a group).
  const shape = (f: StudioField): string => {
    const inner =
      f.type === 'blocks'
        ? `[${[...(f.blocks ?? [])].sort().join('|')}]`
        : f.fields?.length
          ? `{${dataFields(f.fields).map(shape).join(',')}}`
          : '';
    return `${f.name ?? ''}:${f.type}${inner}`;
  };
  return shape(field);
}

/** What the copied thing is called ("Carrier Cards", "Section group"). Pure. */
export function copiedLabel(schema: StudioSchema, copied: CopiedThing): string {
  return copied.kind === 'block' ? blockLabel(schema, copied.block.blockType) : copied.label;
}

/** A stored value read back, or null when it is not one of ours. Pure. */
export function parseCopied(raw: string | null): CopiedBlock | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (
      !isRecord(value) ||
      typeof value.siteId !== 'number' ||
      typeof value.from !== 'string' ||
      typeof value.at !== 'number'
    ) {
      return null;
    }
    const base = { v: 2 as const, siteId: value.siteId, from: value.from, at: value.at };
    const isBlock = (block: unknown): block is Data & { blockType: string } =>
      isRecord(block) && typeof block.blockType === 'string';
    // Version 1 (§18) held only blocks.
    if (value.v === 1 && isBlock(value.block))
      return { ...base, kind: 'block', block: value.block };
    if (value.v !== 2) return null;
    if (value.kind === 'block' && isBlock(value.block)) {
      return { ...base, kind: 'block', block: value.block };
    }
    if (
      value.kind === 'row' &&
      isRecord(value.row) &&
      typeof value.shape === 'string' &&
      typeof value.label === 'string'
    ) {
      return { ...base, kind: 'row', row: value.row, shape: value.shape, label: value.label };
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

/** Keeps `entry` as the copied thing; false when the browser refuses (storage full or off). */
export function writeCopied(entry: CopiedThing & { siteId: number; from: string }): boolean {
  try {
    const value = { ...entry, v: 2, at: Date.now() } as CopiedBlock;
    window.localStorage.setItem(KEY, JSON.stringify(value));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

/** The stored entry as text: a stable snapshot for useSyncExternalStore (parse with parseCopied). */
export function copiedRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Empties the clipboard (the clipboard bar's Clear, studio-admin.md §24). */
export function clearCopied() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Storage off: nothing was kept.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Calls `listener` whenever the copied thing changes, in this tab or another. */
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
 * Why `thing` cannot go into `list` (holding `length` rows): null when it can. Pure. Used for
 * the clipboard and for saved sections alike.
 */
export function fitProblem(
  schema: StudioSchema,
  thing: CopiedThing,
  place: { list: StudioField; length: number },
): string | null {
  if (thing.kind === 'block') {
    const label = schema.blocks[thing.block.blockType]?.labels.singular;
    if (!label) return 'This block no longer exists.';
    if (
      place.list.type !== 'blocks' ||
      !addableBlocks(place.list).includes(thing.block.blockType)
    ) {
      return `${label} cannot go here.`;
    }
  } else if (place.list.type !== 'array' || listShape(place.list) !== thing.shape) {
    return `${thing.label} cannot go here.`;
  }
  return cannotAdd(place.list, place.length) || null;
}

/**
 * Why the copied thing cannot be pasted into `list` on a page of `siteId`; null when it can.
 * Pure.
 */
export function pasteProblem(
  schema: StudioSchema,
  copied: CopiedBlock | null,
  place: { siteId: number; list: StudioField; length: number },
): string | null {
  if (!copied) return 'Nothing copied yet: use Copy (⌘C) on a block or row first.';
  if (copied.siteId !== place.siteId) {
    const label =
      copied.kind === 'block'
        ? (schema.blocks[copied.block.blockType]?.labels.singular ?? 'This block')
        : copied.label;
    return `${label} was copied on another site: things paste only within their own site.`;
  }
  return fitProblem(schema, copied, place);
}
