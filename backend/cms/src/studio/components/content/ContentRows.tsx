'use client';

import type { ContentItem, ContentStatus, FolderRow, PageRow } from '@adstia/sdk';

import { formatBytes } from '@/lib/contentSize';
import { StudioLink as Link } from '@/studio/components/StudioLink';
import { Avatar, Icon, initialsOf } from '@/studio/components/shell/icons';
import { cx } from '@/studio/components/ui';
import { contentHref, editorHref, STATUS_LABELS, type ContentView } from '@/studio/lib/content';
import { timeAgo } from '@/studio/lib/sites';

/** The rows of the Content list (studio-admin.md §5): one per folder, page or author. */

/** A row's key in the selection: collection and id, as both can repeat an id. */
export const contentKey = (item: ContentItem) => `${item.collection}:${item.id}`;

const STATUS_DOT: Record<ContentStatus, string> = {
  published: 'bg-emerald-500',
  changed: 'bg-amber-400 ring-2 ring-amber-200',
  draft: 'border-2 border-slate-300 bg-surface',
};

const CELL_META = 'py-3 text-fg-subtle';
const CELL_SIZE = 'py-3 pr-6 text-right tabular-nums text-fg-subtle';
const NAME_LINK = 'font-medium text-ink hover:text-brand-text';

function SelectBox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      className="size-4 accent-brand"
      checked={checked}
      onChange={onChange}
    />
  );
}

export function FolderLine({
  folder,
  siteSlug,
  sort,
  selected,
  onSelect,
  now,
}: {
  folder: FolderRow;
  siteSlug: string;
  sort: ContentView['sort'];
  selected: boolean;
  onSelect: () => void;
  now: number;
}) {
  return (
    <tr className="transition-colors hover:bg-slate-50">
      <td className="py-3 pl-4">
        {/* The Authors folder is not a record: nothing to select. */}
        {!folder.virtual && (
          <SelectBox
            label={`Select folder ${folder.name}`}
            checked={selected}
            onChange={onSelect}
          />
        )}
      </td>
      <td className="py-3">
        <Icon name="folder" width={18} height={18} className="text-amber-500" />
      </td>
      <td className="py-3">
        <Link href={contentHref(siteSlug, folder.path, { sort })} className={NAME_LINK}>
          {folder.name}
        </Link>
        <div className="text-xs text-fg-subtle">{folder.path}</div>
      </td>
      <td className={CELL_META}>{folder.virtual ? 'Authors folder' : 'Folder'}</td>
      <td className={CELL_SIZE}>{formatBytes(folder.size)}</td>
      <td className={CELL_META}>{timeAgo(folder.updatedAt, now)}</td>
      <td className="py-3">
        <LastEditor editor={folder.lastEditor} />
      </td>
      <td />
    </tr>
  );
}

export function PageLine({
  page,
  siteSlug,
  siteWide,
  template,
  selected,
  onSelect,
  favorite,
  onStar,
  now,
}: {
  page: PageRow;
  siteSlug: string;
  siteWide: boolean;
  template: string;
  selected: boolean;
  onSelect: () => void;
  favorite: boolean;
  /** Null: no favourite (authors). */
  onStar: (() => void) | null;
  now: number;
}) {
  return (
    <tr className={selected ? 'bg-brand-soft' : 'transition-colors hover:bg-slate-50'}>
      <td className="py-3 pl-4">
        <SelectBox label={`Select ${page.name}`} checked={selected} onChange={onSelect} />
      </td>
      <td className="py-3">
        <span
          title={STATUS_LABELS[page.status]}
          className={`block size-3 rounded-full ${STATUS_DOT[page.status]}`}
        >
          <span className="sr-only">{STATUS_LABELS[page.status]}</span>
        </span>
      </td>
      <td className="py-3">
        <Link
          href={editorHref(siteSlug, page.id, page.path, page.collection ?? 'pages')}
          className={NAME_LINK}
        >
          {page.name}
        </Link>
        <div className="text-xs text-fg-subtle">
          {siteWide ? page.path : page.slug ? `/${page.slug}` : page.path}
        </div>
      </td>
      <td className="py-3 text-fg-muted">{template}</td>
      <td className={CELL_SIZE}>{formatBytes(page.size)}</td>
      <td className={CELL_META}>{timeAgo(page.updatedAt, now)}</td>
      <td className="py-3">
        <LastEditor editor={page.lastEditor} />
      </td>
      <td className="py-3 pr-4">
        {onStar && (
          <button
            type="button"
            onClick={onStar}
            aria-pressed={favorite}
            aria-label={favorite ? `Unstar ${page.name}` : `Star ${page.name}`}
            className={cx(
              'rounded-md p-1 transition-colors',
              favorite
                ? 'text-amber-500'
                : 'text-slate-300 hover:bg-slate-100 hover:text-slate-500',
            )}
          >
            <Icon name="star" filled width={18} height={18} />
          </button>
        )}
      </td>
    </tr>
  );
}

function LastEditor({ editor }: { editor: { name: string } | null }) {
  if (!editor) return <span className="text-fg-placeholder">—</span>;
  return (
    <span title={editor.name} className="inline-flex">
      <Avatar initials={initialsOf(editor.name, editor.name)} size="sm" />
      <span className="sr-only">{editor.name}</span>
    </span>
  );
}
