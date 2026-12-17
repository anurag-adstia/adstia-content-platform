import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { BlockRenderer } from '@/components/blocks/BlockRenderer';
import { blockStyleProps } from '@/components/blocks/blockStyle';
import type { BlockData } from '@/components/blocks/types';

const button = (style?: BlockData<'button'>['style']): BlockData =>
  ({ blockType: 'button', ButtonText: 'Go', style }) as BlockData;

describe('the Style section of every block (studio-admin.md §26)', () => {
  it('renders no wrapper when nothing is set', () => {
    expect(blockStyleProps(undefined)).toBeNull();
    expect(blockStyleProps({ spaceAbove: null, hideOn: null, anchor: '  ' })).toBeNull();
    const plain = renderToStaticMarkup(<BlockRenderer block={button()} />);
    const empty = renderToStaticMarkup(<BlockRenderer block={button({})} />);
    expect(empty).toBe(plain);
  });

  it('sets the block’s own margins, hides by device and gives the anchor as id', () => {
    expect(
      blockStyleProps({
        spaceAbove: 'none',
        spaceBelow: 'large',
        hideOn: 'phone',
        anchor: '#compare',
      }),
    ).toEqual({
      id: 'compare',
      className: '[&>*:first-child]:mt-0! [&>*:last-child]:mb-16! max-md:hidden',
    });
    expect(blockStyleProps({ hideOn: 'desktop' })).toEqual({
      id: undefined,
      className: 'md:hidden',
    });
    expect(blockStyleProps({ anchor: 'faq' })).toEqual({ id: 'faq', className: undefined });
  });

  it('wraps the block when something is set', () => {
    const html = renderToStaticMarkup(
      <BlockRenderer block={button({ spaceAbove: 'small', anchor: 'go' })} />,
    );
    expect(html.startsWith('<div id="go" class="[&amp;&gt;*:first-child]:mt-4!">')).toBe(true);
    expect(html).toContain('Go');
  });
});
