import { studioRequest } from '@/lib/studio/store';

import { blockStyleProps } from './blockStyle';
import { blockRegistry } from './registry';
import type { BlockComponent, BlockContext, BlockData, BlockSlug } from './types';

type Props = { block: BlockData; context?: BlockContext };

/**
 * Renders one CMS block with its registered component, inside a wrapper only when its Style
 * section is set (see blockStyle.ts). In a studio preview only, the block is
 * wrapped in a marker (`display: contents`, so layout is unchanged) carrying its document path,
 * which the preview bridge uses for hover, click-to-edit and selection.
 */
export function BlockRenderer({ block, context = {} }: Props) {
  const Component = blockRegistry[block.blockType] as BlockComponent<BlockSlug> | undefined;
  const inner = Component ? (
    <Component block={block} context={context} />
  ) : (
    <MissingBlock slug={block.blockType} />
  );
  const styled = blockStyleProps(block.style);
  const rendered = styled ? <div {...styled}>{inner}</div> : inner;
  const paths = studioRequest().paths;
  if (!paths) return rendered;
  return (
    <div
      data-studio-path={paths.get(block) ?? ''}
      data-studio-kind="block"
      data-studio-name={block.blockType}
      style={{ display: 'contents' }}
    >
      {rendered}
    </div>
  );
}

/** Renders a list of blocks, e.g. a blocks field. */
export function Blocks({
  blocks,
  context,
}: {
  blocks: BlockData[] | null | undefined;
  context?: BlockContext;
}) {
  if (!blocks?.length) return null;
  return blocks.map((block, index) => (
    <BlockRenderer key={block.id ?? index} block={block} context={context} />
  ));
}

/**
 * A block with no renderer yet. Visible in development so it cannot be missed; renders nothing
 * in production (and logs), so visitors never see a placeholder.
 */
function MissingBlock({ slug }: { slug: string }) {
  if (process.env.NODE_ENV === 'production') {
    console.error(`[BlockRenderer] No renderer for block "${slug}"`);
    return null;
  }
  return (
    <div
      role="note"
      style={{ border: '2px dashed #d97706', padding: 12, margin: '12px 0', color: '#92400e' }}
    >
      Block <code>{slug}</code> has no renderer.
    </div>
  );
}
