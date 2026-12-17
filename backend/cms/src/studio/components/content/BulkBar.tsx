'use client';

import type { ContentAction } from '@adstia/sdk';
import type { ReactNode } from 'react';

import { Icon, type IconName } from '@/studio/components/shell/icons';
import { cx } from '@/studio/components/ui';

/** The icon on each bulk action. */
const ACTION_ICONS = {
  publish: 'publish',
  unpublish: 'unpublish',
  move: 'move',
  delete: 'trash',
} as const satisfies Partial<Record<ContentAction, IconName>>;

/** An action on the one selected item; `blocked` says why it is not offered now. */
export type SingleAction = { blocked: string | null; run: () => void };

/**
 * The bar over the Content list while rows are selected (studio-admin.md §12): bulk actions,
 * Rename and Duplicate for a single item, and Clear selection.
 */
export function BulkBar({
  count,
  actions,
  onAction,
  rename,
  duplicate,
  onClear,
}: {
  count: number;
  actions: (keyof typeof ACTION_ICONS)[];
  onAction: (action: keyof typeof ACTION_ICONS) => void;
  /** Null where it is never offered (the Authors folder). */
  rename: SingleAction | null;
  duplicate: SingleAction | null;
  onClear: () => void;
}) {
  return (
    <div className="sticky top-2 z-10 mt-4 flex flex-wrap items-center gap-1 rounded-xl bg-navy px-3 py-2 text-sm text-white shadow-lg">
      <span className="mr-2 pl-1 font-medium tabular-nums">{count} selected</span>
      {actions.map((action) => (
        <BarButton
          key={action}
          icon={ACTION_ICONS[action]}
          danger={action === 'delete'}
          onClick={() => onAction(action)}
        >
          <span className="capitalize">{action === 'move' ? 'Move…' : action}</span>
        </BarButton>
      ))}
      {rename && (
        <BarButton icon="rename" blocked={rename.blocked} onClick={rename.run}>
          Rename…
        </BarButton>
      )}
      {duplicate && (
        <BarButton icon="duplicate" blocked={duplicate.blocked} onClick={duplicate.run}>
          Duplicate…
        </BarButton>
      )}
      <BarButton icon="close" quiet className="ml-auto" onClick={onClear}>
        Clear selection
      </BarButton>
    </div>
  );
}

function BarButton({
  icon,
  danger = false,
  quiet = false,
  blocked = null,
  className,
  onClick,
  children,
}: {
  icon: IconName;
  danger?: boolean;
  quiet?: boolean;
  /** Why it is disabled; shown as its tooltip. */
  blocked?: string | null;
  className?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={blocked !== null}
      title={blocked ?? undefined}
      onClick={onClick}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
        danger
          ? 'font-medium text-red-300 hover:bg-red-500/20'
          : quiet
            ? 'text-chrome-text hover:bg-white/10'
            : 'font-medium hover:bg-white/10',
        className,
      )}
    >
      <Icon name={icon} width={16} height={16} />
      {children}
    </button>
  );
}
