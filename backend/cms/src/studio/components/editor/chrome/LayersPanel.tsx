'use client';

import type { StudioSchema } from '@adstia/sdk';
import { useEffect, useMemo, useRef, useState } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import { cannotAdd, rowKey } from '@/studio/lib/lists';
import { buildTree, type TreeNode } from '@/studio/lib/tree';

import { ActionMenu, DragHandle, DropLine, onRowKeyDown, RowMenu, useRowDrag } from '../lists/rows';
import type { ListActions } from '../lists/useListActions';
import { button } from '@/studio/components/ui';

type Data = Record<string, unknown>;

/** Paths that contain `path`: "a.1.b.2" → "a", "a.1", "a.1.b", "a.1.b.2". */
const ancestorsOf = (path: string) =>
  path.split('.').map((_, index, parts) => parts.slice(0, index + 1).join('.'));

/**
 * Layers (studio-admin.md §6, studio.md §8 milestone 4): the page's lists and their rows as a
 * tree. Click selects (and shows it in the preview); rows open and close; drag, the row menu or
 * the keys reorder, duplicate and delete.
 */
export function LayersPanel({
  schema,
  doc,
  selected,
  select,
  lists,
  onClose,
}: {
  schema: StudioSchema;
  doc: Data;
  selected: string | null;
  select: (path: string | null) => void;
  lists: ListActions;
  onClose: () => void;
}) {
  const tree = useMemo(() => buildTree(schema, doc), [schema, doc]);
  // Rows start closed; the way to the selection opens. Kept by row (rowKey), not by position:
  // a row that moves stays open or closed, and the row that takes its place does not inherit it.
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const keyOf = (path: string) => rowKey(doc, path);
  const [shownFor, setShownFor] = useState<string | null>(null);
  if (selected !== shownFor) {
    // Adjusting state to a new selection while rendering (React's documented pattern).
    setShownFor(selected);
    if (selected) {
      const keys = ancestorsOf(selected).map(keyOf);
      setOpen((current) => new Set([...current, ...keys]));
    }
  }
  const scope = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!selected) return;
    scope.current
      ?.querySelector(`[data-row="${CSS.escape(selected)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  const toggle = (path: string) => {
    const key = keyOf(path);
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  };
  const isOpen = (path: string) => open.has(keyOf(path));

  return (
    <aside
      aria-label="Layers"
      className="flex w-80 shrink-0 flex-col border-r border-slate-200 bg-surface"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h2 className="text-sm font-semibold">Layers</h2>
        <button
          type="button"
          aria-label="Close layers"
          onClick={onClose}
          className={button({ variant: 'ghost', size: 'sm', icon: true })}
        >
          <Icon name="close" width={16} height={16} />
        </button>
      </div>
      <div ref={scope} data-row-scope className="min-h-0 flex-1 overflow-y-auto py-2">
        <button
          type="button"
          data-row=""
          onClick={() => select(null)}
          className={`mx-2 mb-1 flex w-[calc(100%-1rem)] items-center gap-2 rounded px-2 py-1.5 text-left text-sm font-semibold ${
            selected === null ? 'bg-teal-50 text-teal-900' : 'text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Icon name="page" width={16} height={16} className="text-slate-400" />
          {typeof doc.name === 'string' && doc.name ? doc.name : 'Page'}
        </button>
        {tree.length === 0 ? (
          <p className="px-4 text-sm text-slate-500">This page has no lists of blocks or rows.</p>
        ) : (
          <Nodes nodes={tree} depth={0} ctx={{ selected, select, lists, isOpen, toggle }} />
        )}
      </div>
    </aside>
  );
}

interface Ctx {
  selected: string | null;
  select: (path: string | null) => void;
  lists: ListActions;
  isOpen: (path: string) => boolean;
  toggle: (path: string) => void;
}

function Nodes({ nodes, depth, ctx }: { nodes: TreeNode[]; depth: number; ctx: Ctx }) {
  return (
    <ul>
      {nodes.map((node) =>
        node.kind === 'list' ? (
          <ListNode key={node.path} node={node} depth={depth} ctx={ctx} />
        ) : (
          <li key={node.path}>
            <Line node={node} depth={depth} ctx={ctx} />
          </li>
        ),
      )}
    </ul>
  );
}

const indent = (depth: number) => ({ paddingLeft: `${8 + depth * 14}px` });

function ListNode({
  node,
  depth,
  ctx,
}: {
  node: Extract<TreeNode, { kind: 'list' }>;
  depth: number;
  ctx: Ctx;
}) {
  const drag = useRowDrag(node.path, (from, to) => ctx.lists.move(node.path, from, to));
  const full = cannotAdd(node.field, node.rows);
  return (
    <li>
      <div className="group flex items-center gap-1 pr-2" style={indent(depth)}>
        <button
          type="button"
          data-row={node.path}
          onClick={() => ctx.select(node.path)}
          className={`min-w-0 flex-1 truncate rounded px-2 py-1 text-left text-2xs font-semibold tracking-wide uppercase ${
            ctx.selected === node.path
              ? 'bg-teal-50 text-teal-900'
              : 'text-slate-500 hover:bg-slate-50'
          }`}
        >
          {node.label} <span className="font-normal text-slate-400">· {node.rows}</span>
        </button>
        <button
          type="button"
          onClick={() => ctx.lists.add(node.path, node.rows)}
          disabled={Boolean(full)}
          title={full ?? `Add to ${node.label}`}
          aria-label={`Add to ${node.label}`}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-teal-800 disabled:opacity-40"
        >
          <Icon name="plus" width={14} height={14} />
        </button>
      </div>
      {node.children.length > 0 && (
        <ul>
          {node.children.map((child, index) => (
            <li key={child.path}>
              <div {...drag.rowProps(index)} className="relative">
                <Line node={child} depth={depth + 1} ctx={ctx} drag={drag} />
                {drag.over?.index === index && <DropLine where={drag.over.where} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function Line({
  node,
  depth,
  ctx,
  drag,
}: {
  node: Exclude<TreeNode, { kind: 'list' }>;
  depth: number;
  ctx: Ctx;
  drag?: ReturnType<typeof useRowDrag>;
}) {
  const expandable = node.children.length > 0;
  const isOpen = node.kind === 'group' || ctx.isOpen(node.path);
  const active = ctx.selected === node.path;
  const place =
    node.kind === 'row'
      ? {
          listPath: node.list.path,
          field: node.list.field,
          index: node.list.index,
          length: node.list.length,
        }
      : null;
  return (
    <>
      <div
        className={`flex items-center gap-0.5 pr-2 ${active ? 'bg-teal-50' : 'hover:bg-slate-50'}`}
        style={indent(depth)}
      >
        {expandable && node.kind !== 'group' ? (
          <button
            type="button"
            aria-label={`${node.label}: show what it contains`}
            aria-expanded={isOpen}
            onClick={() => ctx.toggle(node.path)}
            className="rounded p-0.5 text-slate-400 hover:text-slate-700"
          >
            <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} width={14} height={14} />
          </button>
        ) : (
          <span className="w-[18px]" />
        )}
        {drag && place && <DragHandle {...drag.handleProps(place.index)} />}
        <button
          type="button"
          data-row={node.path}
          aria-current={active ? 'true' : undefined}
          onClick={() => ctx.select(node.path)}
          onKeyDown={(event) => {
            if (place) onRowKeyDown(event, ctx.lists, place);
            if (expandable && node.kind !== 'group') {
              if (event.key === 'ArrowRight' && !isOpen && !event.altKey) ctx.toggle(node.path);
              if (event.key === 'ArrowLeft' && isOpen && !event.altKey) ctx.toggle(node.path);
            }
          }}
          className={`min-w-0 flex-1 truncate rounded px-1.5 py-1 text-left text-sm ${
            active ? 'font-semibold text-teal-900' : 'text-slate-800'
          } ${node.kind === 'group' ? 'text-xs font-semibold text-slate-600' : ''}`}
        >
          {node.label}
          {node.kind === 'embedded' && (
            <span className="ml-1.5 text-xs font-normal text-slate-400">in text</span>
          )}
          {node.kind !== 'group' && node.summary && (
            <span className="ml-1.5 text-xs font-normal text-slate-400">{node.summary}</span>
          )}
        </button>
        {place && <RowMenu actions={ctx.lists} place={place} label={node.label} />}
        {node.kind === 'embedded' && <TextBlockMenu node={node} ctx={ctx} />}
      </div>
      {expandable && isOpen && <Nodes nodes={node.children} depth={depth + 1} ctx={ctx} />}
    </>
  );
}

/** The menu of a block in text: the same actions, done in the text (milestone 5). */
function TextBlockMenu({ node, ctx }: { node: Extract<TreeNode, { kind: 'embedded' }>; ctx: Ctx }) {
  const hash = node.path.lastIndexOf('#');
  const fieldPath = node.path.slice(0, hash);
  const id = node.path.slice(hash + 1);
  return (
    <ActionMenu
      label={node.label}
      up={{ run: () => ctx.lists.text.move(fieldPath, id, -1) }}
      down={{ run: () => ctx.lists.text.move(fieldPath, id, 1) }}
      duplicate={{ run: () => ctx.lists.text.duplicate(fieldPath, id) }}
      copy={{ run: () => ctx.lists.text.copy(fieldPath, id) }}
      save={{ run: () => ctx.lists.text.saveAs(fieldPath, id) }}
      remove={{ run: () => ctx.lists.text.remove(fieldPath, id) }}
    />
  );
}
