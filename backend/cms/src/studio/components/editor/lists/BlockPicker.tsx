'use client';

import { BLOCK_GROUP, BLOCK_GROUPS, type BlockSlug } from '@adstia/blocks';
import type { StudioSchema } from '@adstia/sdk';
import { useEffect, useId, useRef, useState } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import { onCopiedChange, readCopied, type CopiedBlock } from '@/studio/lib/clipboard';
import { savedFor, type SavedSectionRow } from '@/studio/lib/saved';
import { button, FIELD } from '@/studio/components/ui';

export interface PickerList {
  path: string;
  label: string;
  /** Blocks this list accepts. */
  blocks: string[];
}

/** Picker groups, then search: the blocks `allowed` here, by group, matching `search`. */
export function pickerGroups(schema: StudioSchema, allowed: string[], search: string) {
  const query = search.trim().toLowerCase();
  const blocks = allowed
    .map((slug) => schema.blocks[slug])
    .filter((block) => block !== undefined)
    .filter(
      (block) =>
        !query ||
        block.labels.singular.toLowerCase().includes(query) ||
        block.slug.toLowerCase().includes(query),
    )
    .sort((a, b) => a.labels.singular.localeCompare(b.labels.singular));
  const groupOf = (slug: string) => BLOCK_GROUP[slug as BlockSlug] ?? 'Other';
  return [...BLOCK_GROUPS, 'Other' as const]
    .map((group) => ({ group, blocks: blocks.filter((block) => groupOf(block.slug) === group) }))
    .filter((entry) => entry.blocks.length > 0);
}

/**
 * Add a block (studio.md §8, milestone 4): only the blocks the list accepts, grouped and
 * searchable. When the place is not known yet (the Blocks rail with nothing selected in a
 * blocks list), the editor first chooses the list; the block goes at its end.
 */
export function BlockPicker({
  schema,
  lists,
  initial,
  onPick,
  paste,
  saved,
  outer,
  pasteDocument,
  onClose,
}: {
  schema: StudioSchema;
  /** One list (the place is known), or every blocks list on the page to choose from. */
  lists: PickerList[];
  /**
   * The page's own list around the place (adding inside a block): its blocks are offered too,
   * below, going right after the block the place is in (`label` says so).
   */
  outer?: PickerList | null;
  initial?: string;
  onPick: (listPath: string, blockType: string) => void;
  /** Paste the copied block here instead (§18); left out where pasting is not offered. */
  paste?: { problem: (listPath: string) => string | null; run: (listPath: string) => void };
  /**
   * Paste document (§30): a Google Doc, Word page or .docx file as Content Sections; offered
   * where this list or the page's list around it takes them.
   */
  pasteDocument?: (listPath: string) => void;
  /** The site's saved sections (§19.2): those the list accepts are offered first. */
  saved?: { rows: SavedSectionRow[]; pick: (listPath: string, row: SavedSectionRow) => void };
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [search, setSearch] = useState('');
  const [listPath, setListPath] = useState(initial ?? lists[0]?.path ?? '');
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const [copied, setCopied] = useState<CopiedBlock | null>(null);
  useEffect(() => {
    if (!paste) return;
    const update = () => setCopied(readCopied());
    update();
    return onCopiedChange(update);
  }, [paste]);
  const list = lists.find((entry) => entry.path === listPath);
  // Rows (a Section group) paste from their own list's chooser, not here.
  const copiedLabel =
    copied?.kind === 'block' ? schema.blocks[copied.block.blockType]?.labels.singular : undefined;
  const pasteProblem = paste && copied && list ? paste.problem(list.path) : null;
  const groups = list ? pickerGroups(schema, list.blocks, search) : [];
  const outerGroups = outer ? pickerGroups(schema, outer.blocks, search) : [];
  const savedHere =
    saved && list ? savedFor(saved.rows, { type: 'blocks', blocks: list.blocks }, search) : [];
  const firstHere = groups[0]?.blocks[0];
  const first = firstHere
    ? { list: listPath, slug: firstHere.slug }
    : outer && outerGroups[0]?.blocks[0]
      ? { list: outer.path, slug: outerGroups[0].blocks[0].slug }
      : null;

  return (
    <dialog
      ref={dialog}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      aria-labelledby={titleId}
      className="m-auto flex max-h-[80vh] w-full max-w-xl flex-col rounded-xl p-0 backdrop:bg-scrim/40"
    >
      <div className="border-b border-slate-200 p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold text-ink">
            Add a block
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={button({ variant: 'ghost', size: 'sm', icon: true })}
          >
            <Icon name="close" width={18} height={18} />
          </button>
        </div>
        {lists.length > 1 ? (
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Add to</span>
            <select
              className={FIELD}
              value={listPath}
              onChange={(event) => setListPath(event.target.value)}
            >
              {lists.map((entry) => (
                <option key={entry.path} value={entry.path}>
                  {entry.label}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-slate-500">The block goes at its end.</span>
          </label>
        ) : (
          // With the page's sections offered too, each group carries its own heading below.
          list &&
          !(outer && outerGroups.length > 0) && (
            <p className="mt-1 text-sm text-slate-500">In {list.label}</p>
          )
        )}
        <label className="mt-3 flex items-center gap-2 rounded-md border border-slate-300 px-2.5 focus-within:border-teal-600">
          <Icon name="search" width={16} height={16} className="text-slate-400" />
          <input
            autoFocus
            type="search"
            aria-label="Search blocks"
            placeholder="Search blocks…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && first) {
                event.preventDefault();
                onPick(first.list, first.slug);
              }
            }}
            className="w-full py-2 text-sm outline-none"
          />
        </label>
        {pasteDocument &&
          list &&
          (list.blocks.includes('contentSection') || outer?.blocks.includes('contentSection')) && (
            <button
              type="button"
              onClick={() => pasteDocument(list.path)}
              className="mt-3 flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm text-slate-800 hover:border-teal-600 hover:bg-teal-50"
            >
              <Icon name="fileText" width={14} height={14} className="shrink-0 text-teal-700" />
              <span className="min-w-0">
                <strong className="font-semibold">Paste a document</strong>
                <span className="block truncate text-xs text-slate-500">
                  A Google Doc or Word file as Content Sections, one per H2
                </span>
              </span>
            </button>
          )}
        {paste && copied && copiedLabel && list && (
          <button
            type="button"
            disabled={Boolean(pasteProblem)}
            onClick={() => paste.run(list.path)}
            className="mt-3 flex w-full items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-left text-sm text-teal-900 hover:bg-teal-100 disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-500 disabled:hover:bg-slate-50"
          >
            <Icon name="plus" width={14} height={14} />
            <span className="min-w-0">
              <strong className="font-semibold">Paste {copiedLabel}</strong>
              <span className="block truncate text-xs">
                {pasteProblem ?? `Copied from ${copied.from}`}
              </span>
            </span>
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {lists.length === 0 && (
          <p className="text-sm text-slate-500">This page has no list that takes blocks.</p>
        )}
        {list && groups.length === 0 && savedHere.length === 0 && outerGroups.length === 0 && (
          <p className="text-sm text-slate-500">No block matches “{search}”.</p>
        )}
        {saved && savedHere.length > 0 && (
          <section className="mb-5">
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Saved sections
            </h3>
            <ul className="space-y-2">
              {savedHere.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => saved.pick(listPath, row)}
                    className="flex w-full items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-left text-sm hover:border-teal-600 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    <Icon name="blocks" width={16} height={16} className="shrink-0 text-teal-700" />
                    <span className="min-w-0">
                      <strong className="block truncate font-medium text-slate-800">
                        {row.name}
                      </strong>
                      <span className="block truncate text-xs text-slate-500">
                        {row.summary}
                        {row.savedBy ? ` · saved by ${row.savedBy}` : ''}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {outer && outerGroups.length > 0 && groups.length > 0 && (
          <h3 className="mb-3 text-sm font-semibold text-slate-700">In {list?.label}</h3>
        )}
        <BlockGroups groups={groups} onPick={(slug) => onPick(listPath, slug)} />
        {outer && outerGroups.length > 0 && (
          <div className={groups.length > 0 ? 'mt-6 border-t border-slate-200 pt-5' : undefined}>
            <h3 className="mb-3 text-sm font-semibold text-slate-700">{outer.label}</h3>
            <BlockGroups groups={outerGroups} onPick={(slug) => onPick(outer.path, slug)} />
          </div>
        )}
      </div>
    </dialog>
  );
}

/** Blocks by group, as buttons. */
function BlockGroups({
  groups,
  onPick,
}: {
  groups: ReturnType<typeof pickerGroups>;
  onPick: (slug: string) => void;
}) {
  return groups.map(({ group, blocks }) => (
    <section key={group} className="mb-5 last:mb-0">
      <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">{group}</h3>
      <ul className="grid grid-cols-2 gap-2">
        {blocks.map((block) => (
          <li key={block.slug}>
            <button
              type="button"
              onClick={() => onPick(block.slug)}
              className="flex w-full items-center gap-2 rounded-md border border-slate-200 px-3 py-2.5 text-left text-sm font-medium text-slate-800 hover:border-teal-600 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-brand"
            >
              <Icon name="blocks" width={16} height={16} className="shrink-0 text-slate-400" />
              {block.labels.singular}
            </button>
          </li>
        ))}
      </ul>
    </section>
  ));
}
