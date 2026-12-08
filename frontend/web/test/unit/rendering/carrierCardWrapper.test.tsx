import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import CarrierCardWrapperView from '@/components/bloks/CarrierCardWrapperView';

const cards = [1, 2, 3].map((n) => ({ key: String(n), node: <div>card {n}</div> }));
const html = (props: Partial<Parameters<typeof CarrierCardWrapperView>[0]> = {}) =>
  renderToStaticMarkup(
    <CarrierCardWrapperView
      headline="Top picks"
      description="Compared."
      cards={cards}
      {...props}
    />,
  );

describe('CarrierCardWrapperView layout', () => {
  it('keeps the single column it always had when nothing is set', () => {
    for (const markup of [
      html(),
      html({ cardGrid: null, textAlign: null }),
      html({ cardGrid: '1' }),
    ]) {
      expect(markup).toContain('<div class="mb-4 grid grid-cols-1">');
      expect(markup).toContain('<h2>Top picks</h2><p>Compared.</p>');
    }
  });

  it('lays cards out in up to the chosen columns, one per row on phones', () => {
    expect(html({ cardGrid: '2' })).toContain('class="mb-4 grid grid-cols-1 gap-6 md:grid-cols-2"');
    expect(html({ cardGrid: '3' })).toContain('md:grid-cols-2 lg:grid-cols-3');
    expect(html({ cardGrid: '4' })).toContain('md:grid-cols-2 lg:grid-cols-4');
  });

  it('Auto wraps cards in a row, each in an item that grows from 18rem', () => {
    const markup = html({ cardGrid: 'auto' });
    expect(markup).toContain('<div class="mb-4 flex flex-wrap gap-6">');
    expect(markup.match(/<div class="min-w-0 flex-\[1_1_18rem\]">/g)).toHaveLength(3);
    expect(markup).toContain('<div class="min-w-0 flex-[1_1_18rem]"><div>card 1</div></div>');
    expect(markup).not.toContain('grid');
  });

  it('aligns the headline and description', () => {
    expect(html({ textAlign: 'center' })).toContain(
      '<h2 class="text-center">Top picks</h2><p class="text-center">Compared.</p>',
    );
    expect(html({ textAlign: 'right' })).toContain('<h2 class="text-right">');
    expect(html({ textAlign: 'left' })).toContain('<h2>Top picks</h2>');
  });
});
