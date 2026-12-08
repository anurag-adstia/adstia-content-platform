'use client';

import type { StudioField } from '@adstia/sdk';
import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { Floating } from '@/studio/components/shell/Floating';
import { Icon } from '@/studio/components/shell/icons';
import { cannotAdd } from '@/studio/lib/lists';

import { focusRow, type ListActions } from './useListActions';

/**
 * Controls every row of a list has, in the fields panel and in Layers (studio.md §8,
 * milestone 4): a menu, a drag handle, and keys on the focused row.
 */

export interface RowPlace {
  listPath: string;
  field: StudioField;
  index: number;
  length: number;
}

const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * Keys on a focused row: Alt+↑/↓ moves it, ⌘D / Ctrl+D duplicates, ⌘C / ⌘V copies it and
 * pastes after it (§18, §19), Delete / Backspace deletes. Focus stays on the row (at its new place).
 */
export function onRowKeyDown(
  event: KeyboardEvent<HTMLElement>,
  actions: ListActions,
  { listPath, field, index, length }: RowPlace,
) {
  const scope = event.currentTarget.closest('[data-row-scope]');
  const mod = isMac() ? event.metaKey : event.ctrlKey;
  if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    event.preventDefault();
    const to = index + (event.key === 'ArrowUp' ? -1 : 1);
    if (to < 0 || to >= length) return;
    actions.move(listPath, index, to);
    focusRow(scope, `${listPath}.${to}`);
  } else if (mod && event.key.toLowerCase() === 'd') {
    event.preventDefault();
    if (cannotAdd(field, length)) return;
    actions.duplicate(listPath, index);
    focusRow(scope, `${listPath}.${index + 1}`);
  } else if (mod && event.key.toLowerCase() === 'c') {
    event.preventDefault();
    actions.copy(listPath, index);
  } else if (mod && event.key.toLowerCase() === 'v') {
    event.preventDefault();
    actions.paste(listPath, index + 1);
    if (!actions.pasteProblem(listPath)) focusRow(scope, `${listPath}.${index + 1}`);
  } else if ((event.key === 'Delete' || event.key === 'Backspace') && !event.repeat) {
    event.preventDefault();
    actions.remove(listPath, index);
    if (length > 1) focusRow(scope, `${listPath}.${Math.min(index, length - 2)}`);
  }
}

/** The row being dragged: only one at a time, and only within its own list. */
let dragging: { listPath: string; index: number } | null = null;

const DRAG_TYPE = 'application/x-adstia-row';

/** Drag to reorder within one list (native drag and drop). */
export function useRowDrag(listPath: string, onMove: (from: number, to: number) => void) {
  const [over, setOver] = useState<{ index: number; where: 'before' | 'after' } | null>(null);

  const handleProps = (index: number) => ({
    draggable: true,
    onDragStart: (event: DragEvent<HTMLElement>) => {
      dragging = { listPath, index };
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData(DRAG_TYPE, `${listPath}.${index}`);
      // The whole row follows the pointer, not just the handle.
      const row = event.currentTarget.closest<HTMLElement>('[data-drag-row]');
      if (row) event.dataTransfer.setDragImage(row, 16, 16);
    },
    onDragEnd: () => {
      dragging = null;
      setOver(null);
    },
  });

  const rowProps = (index: number) => ({
    'data-drag-row': true,
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (dragging?.listPath !== listPath) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      const box = event.currentTarget.getBoundingClientRect();
      const where = event.clientY < box.top + box.height / 2 ? 'before' : 'after';
      setOver((current) =>
        current?.index === index && current.where === where ? current : { index, where },
      );
    },
    onDragLeave: (event: DragEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
        setOver((current) => (current?.index === index ? null : current));
      }
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      if (dragging?.listPath !== listPath || !over) return;
      event.preventDefault();
      const from = dragging.index;
      const slot = over.where === 'after' ? over.index + 1 : over.index;
      const to = slot > from ? slot - 1 : slot;
      dragging = null;
      setOver(null);
      if (to !== from) onMove(from, to);
    },
  });

  return { over, handleProps, rowProps };
}

/** The line a dragged row would land on. */
export function DropLine({ where }: { where: 'before' | 'after' }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute right-0 left-0 h-0.5 rounded bg-teal-600 ${
        where === 'before' ? '-top-px' : '-bottom-px'
      }`}
    />
  );
}

export function DragHandle(props: ReturnType<ReturnType<typeof useRowDrag>['handleProps']>) {
  return (
    <span
      {...props}
      title="Drag to move"
      aria-hidden
      className="flex cursor-grab items-center px-0.5 text-slate-400 hover:text-slate-700 active:cursor-grabbing"
    >
      <Icon name="grip" width={14} height={14} />
    </span>
  );
}

/** What a menu entry does, and why it cannot now (shown as its tooltip), if so. */
export interface MenuAction {
  run: () => void;
  /** Worked out when the menu opens, when given as a function (the clipboard changes). */
  disabled?: string | false | null | (() => string | false | null);
}

/**
 * Move up, Move down, Duplicate, Copy, Paste after, Delete: for list rows and for blocks in
 * text. Copy and Paste after show only when given (§18, §19).
 */
export function ActionMenu({
  label,
  up,
  down,
  duplicate,
  copy,
  paste,
  save,
  remove,
  align = 'right',
}: {
  /** What the menu is for ("Hero"), for screen readers. */
  label: string;
  up: MenuAction;
  down: MenuAction;
  duplicate: MenuAction;
  copy?: MenuAction;
  paste?: MenuAction;
  /** Save as section… (§19.2). */
  save?: MenuAction;
  remove: MenuAction;
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | globalThis.KeyboardEvent) => {
      if (
        event instanceof globalThis.KeyboardEvent
          ? event.key === 'Escape'
          : !ref.current?.contains(event.target as Node) &&
            !menu.current?.contains(event.target as Node)
      ) {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close, true);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close, true);
    };
  }, [open]);

  const mod = isMac() ? '⌘' : 'Ctrl+';
  const item = (text: string, keys: string, action: MenuAction) => {
    const disabled = typeof action.disabled === 'function' ? action.disabled() : action.disabled;
    return (
      <button
        type="button"
        role="menuitem"
        disabled={Boolean(disabled)}
        title={disabled || undefined}
        onClick={() => {
          setOpen(false);
          action.run();
        }}
        className="flex w-full items-center justify-between gap-4 px-3 py-1.5 text-left text-sm hover:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-transparent"
      >
        {text}
        <kbd className="text-[11px] text-slate-400">{keys}</kbd>
      </button>
    );
  };

  return (
    <div ref={ref} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More for ${label}`}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((current) => !current);
        }}
        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
      >
        <Icon name="dots" width={16} height={16} />
      </button>
      {open && (
        <Floating anchor={button} floatingRef={menu} align={align}>
          <div
            role="menu"
            aria-label={`More for ${label}`}
            className="w-52 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
          >
            {item('Move up', '⌥↑', up)}
            {item('Move down', '⌥↓', down)}
            {item('Duplicate', `${mod}D`, duplicate)}
            {copy && item('Copy', `${mod}C`, copy)}
            {paste && item('Paste after', `${mod}V`, paste)}
            {save && item('Save as section…', '', save)}
            <div className="my-1 border-t border-slate-100" />
            {item('Delete', '⌫', remove)}
          </div>
        </Floating>
      )}
    </div>
  );
}

/**
 * What can be saved as a section (§19.2): any block, and a row of a top-level list of the page
 * (a Section group, an About section), not a FAQ item or a card.
 */
export const saveable = ({ field, listPath }: Pick<RowPlace, 'field' | 'listPath'>) =>
  field.type === 'blocks' || !listPath.includes('.');

/** The menu of a list row. */
export function RowMenu({
  actions,
  place,
  label,
  align,
}: {
  actions: ListActions;
  place: RowPlace;
  label: string;
  align?: 'left' | 'right';
}) {
  const { listPath, field, index, length } = place;
  return (
    <ActionMenu
      label={label}
      align={align}
      up={{
        run: () => actions.move(listPath, index, index - 1),
        disabled: index === 0 && 'Already first',
      }}
      down={{
        run: () => actions.move(listPath, index, index + 1),
        disabled: index === length - 1 && 'Already last',
      }}
      duplicate={{
        run: () => actions.duplicate(listPath, index),
        disabled: cannotAdd(field, length),
      }}
      copy={{ run: () => actions.copy(listPath, index) }}
      {...(saveable(place) && { save: { run: () => actions.saveAs(listPath, index) } })}
      paste={{
        run: () => actions.paste(listPath, index + 1),
        disabled: () => actions.pasteProblem(listPath),
      }}
      remove={{ run: () => actions.remove(listPath, index) }}
    />
  );
}

/** "+" between rows, shown on hover and on keyboard focus. */
export function InsertGap({
  onClick,
  label,
  disabled,
}: {
  onClick: () => void;
  label: string;
  disabled?: string | null;
}) {
  if (disabled) return <div className="h-1" />;
  return (
    <div className="group relative flex h-2 items-center justify-center">
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        title={label}
        className="z-10 flex size-5 items-center justify-center rounded-full bg-teal-700 text-white opacity-0 shadow transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      >
        <Icon name="plus" width={12} height={12} />
      </button>
      <span className="pointer-events-none absolute right-2 left-2 h-px bg-teal-600 opacity-0 group-hover:opacity-100" />
    </div>
  );
}

export function AddButton({
  onClick,
  children,
  disabled,
}: {
  onClick: () => void;
  children: ReactNode;
  disabled?: string | null;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={Boolean(disabled)}
      title={disabled ?? undefined}
      className="mt-2 flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 px-3 py-1.5 text-sm font-medium text-teal-800 hover:border-teal-600 hover:bg-teal-50 disabled:border-slate-200 disabled:text-slate-400 disabled:hover:bg-transparent"
    >
      <Icon name="plus" width={14} height={14} />
      {children}
    </button>
  );
}
