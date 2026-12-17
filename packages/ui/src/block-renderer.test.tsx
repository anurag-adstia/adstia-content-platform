import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BlockRenderer } from './block-renderer.js';

const Hero = ({ heading }: { heading: string }) => <h1>{heading}</h1>;

describe('BlockRenderer', () => {
  it('renders blocks in order with their data', () => {
    const html = renderToStaticMarkup(
      <BlockRenderer
        components={{ hero: Hero }}
        blocks={[
          { blockType: 'hero', id: '1', heading: 'One' },
          { blockType: 'hero', id: '2', heading: 'Two' },
        ]}
      />,
    );
    expect(html).toBe('<h1>One</h1><h1>Two</h1>');
  });

  it('skips unknown blocks and reports them', () => {
    const onUnknownBlock = vi.fn();
    const html = renderToStaticMarkup(
      <BlockRenderer
        components={{ hero: Hero }}
        blocks={[{ blockType: 'mystery' }, { blockType: 'hero', heading: 'Ok' }]}
        onUnknownBlock={onUnknownBlock}
      />,
    );
    expect(html).toBe('<h1>Ok</h1>');
    expect(onUnknownBlock).toHaveBeenCalledWith('mystery');
  });
});
