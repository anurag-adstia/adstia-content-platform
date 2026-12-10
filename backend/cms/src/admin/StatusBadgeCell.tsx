import type { DefaultCellComponentProps } from 'payload';

const LABELS: Record<string, string> = { draft: 'Draft', published: 'Published' };

/** List-view cell for `_status`: a coloured badge instead of plain text. Styled in custom.scss. */
export function StatusBadgeCell({ cellData }: DefaultCellComponentProps) {
  const status = typeof cellData === 'string' ? cellData : 'draft';
  return (
    <span className={`status-badge status-badge--${status}`}>
      <span className="status-badge__dot" aria-hidden />
      {LABELS[status] ?? status}
    </span>
  );
}
