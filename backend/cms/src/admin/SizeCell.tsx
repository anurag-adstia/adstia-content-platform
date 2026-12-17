import type { DefaultCellComponentProps } from 'payload';

import { formatBytes } from '../lib/contentSize';

/** List-view cell for a size in bytes (`contentSize`): "18 KB", "1.2 MB". */
export function SizeCell({ cellData }: DefaultCellComponentProps) {
  return (
    <span className="size-cell">{formatBytes(typeof cellData === 'number' ? cellData : null)}</span>
  );
}
