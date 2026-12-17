import type { CSSProperties } from 'react';

/**
 * The Layout section of list blocks (studio-admin.md §25): Columns, Gap and Align. A block
 * keeps its old classes until the editor sets something it never had (a gap, an alignment,
 * or Auto where it had no Auto): existing pages look as they did.
 */

export type ListColumns = 'auto' | '1' | '2' | '3' | '4';
export type ListGap = 'small' | 'medium' | 'large';
export type ListAlign = 'left' | 'center' | 'right';

export interface ListLayout {
  columns?: ListColumns | null;
  gap?: ListGap | null;
  align?: ListAlign | null;
}

const GAPS: Record<ListGap, string> = { small: '0.75rem', medium: '1.5rem', large: '2.5rem' };
const JUSTIFY: Record<ListAlign, string> = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end',
};

/**
 * A fixed number of columns: one on phones, up to two on tablets, the chosen number on wide
 * screens, as the blocks always did. Widths come from CSS variables, so any gap works; the
 * item is a one-cell grid, so the card fills its row's height whatever wraps it.
 */
const COLUMN_ITEM =
  'grid min-w-0 w-full shrink-0 md:w-[calc((100%_-_(var(--cols-md)_-_1)*var(--list-gap))/var(--cols-md))] lg:w-[calc((100%_-_(var(--cols-lg)_-_1)*var(--list-gap))/var(--cols-lg))]';
/** Auto: items of at least 18rem share each row; aligned, they keep 18rem and sit left, centre or right. */
const AUTO_ITEM_GROW = 'grid min-w-0 flex-[1_1_18rem]';
const AUTO_ITEM_FIXED = 'grid min-w-0 flex-[0_1_18rem]';

export interface ListLayoutRender {
  container: string;
  style: CSSProperties;
  /** Class of the element around each item. */
  item: string;
}

/** Whether a block shows its old layout: nothing set that it did not have. */
export const keepsOldLayout = (layout: ListLayout, oldColumns: readonly (string | null)[]) =>
  !layout.gap && !layout.align && oldColumns.includes(layout.columns ?? null);

/** The wrapping row for a layout; `fallback` stands for empty Columns on this block. */
export function listLayout(layout: ListLayout, fallback: ListColumns): ListLayoutRender {
  const columns = layout.columns ?? fallback;
  const gap = GAPS[layout.gap ?? 'medium'];
  const container = `flex flex-wrap ${JUSTIFY[layout.align ?? 'left']}`;
  if (columns === 'auto') {
    return { container, style: { gap }, item: layout.align ? AUTO_ITEM_FIXED : AUTO_ITEM_GROW };
  }
  const count = Number(columns);
  return {
    container,
    style: {
      gap,
      '--list-gap': gap,
      '--cols-md': Math.min(count, 2),
      '--cols-lg': count,
    } as CSSProperties,
    item: COLUMN_ITEM,
  };
}
