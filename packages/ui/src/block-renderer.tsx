import type { ComponentType } from 'react';

export interface RenderableBlock {
  blockType: string;
  id?: string | null;
  [key: string]: unknown;
}

// Block components receive the block's own data as props.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BlockComponents = Record<string, ComponentType<any>>;

export interface BlockRendererProps {
  blocks: readonly RenderableBlock[] | null | undefined;
  components: BlockComponents;
  /** Called for a blockType with no component, instead of crashing the page. */
  onUnknownBlock?: (blockType: string) => void;
}

/** Renders a page `layout` with the given block components. Shared by web and live preview. */
export function BlockRenderer({ blocks, components, onUnknownBlock }: BlockRendererProps) {
  if (!blocks?.length) return null;
  return (
    <>
      {blocks.map((block, index) => {
        const Component = components[block.blockType];
        if (!Component) {
          onUnknownBlock?.(block.blockType);
          return null;
        }
        const { blockType: _blockType, ...props } = block;
        return <Component key={block.id ?? `${block.blockType}-${index}`} {...props} />;
      })}
    </>
  );
}
