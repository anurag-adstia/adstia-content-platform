import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import CardsWrapperView from '@/components/bloks/CardsWrapperView';
import CarrierCardWrapperView from '@/components/bloks/CarrierCardWrapperView';
import SmallCarrierCardGridView from '@/components/bloks/SmallCarrierCardGridView';
import { keepsOldLayout, listLayout } from '@/components/bloks/listLayout';

const slots = [1, 2].map((n) => ({ key: String(n), node: <div>card {n}</div> }));
const cards = [1, 2].map((n) => ({ key: String(n), title: `Card ${n}` }));

describe('the Layout section of list blocks (studio-admin.md §25)', () => {
  it('keeps the old classes until something new is set', () => {
    expect(keepsOldLayout({}, [null])).toBe(true);
    expect(keepsOldLayout({ columns: '3' }, [null, '3'])).toBe(true);
    expect(keepsOldLayout({ columns: 'auto' }, [null, '3'])).toBe(false);
    expect(keepsOldLayout({ gap: 'small' }, [null])).toBe(false);
    expect(keepsOldLayout({ align: 'center' }, [null])).toBe(false);
  });

  it('fixed columns: widths from the gap and the column count, two at most on tablets', () => {
    const row = listLayout({ columns: '3', gap: 'large', align: 'center' }, '1');
    expect(row.container).toBe('flex flex-wrap justify-center');
    expect(row.style).toEqual({
      gap: '2.5rem',
      '--list-gap': '2.5rem',
      '--cols-md': 2,
      '--cols-lg': 3,
    });
    expect(row.item).toContain('md:w-[calc(');
    expect(listLayout({ gap: 'small' }, '4').style).toMatchObject({
      '--cols-lg': 4,
      gap: '0.75rem',
    });
  });

  it('Auto: items grow to fill rows; aligned, they keep 18rem and sit where asked', () => {
    expect(listLayout({ columns: 'auto' }, '1').item).toContain('flex-[1_1_18rem]');
    const aligned = listLayout({ columns: 'auto', align: 'right' }, '1');
    expect(aligned.item).toContain('flex-[0_1_18rem]');
    expect(aligned.container).toContain('justify-end');
  });

  it('Cards: old pages render as before; a gap switches to the wrapping row', () => {
    const old = renderToStaticMarkup(<CardsWrapperView cardGrid="3" cards={cards} />);
    expect(old).toContain('class="grid gap-6 rounded-[14px] md:grid-cols-3"');
    const empty = renderToStaticMarkup(<CardsWrapperView cards={cards} />);
    expect(empty).toContain('class="grid gap-6 rounded-[14px] md:grid-cols-2 lg:grid-cols-4"');
    const spaced = renderToStaticMarkup(
      <CardsWrapperView cardGrid="3" gap="small" itemsAlign="center" cards={cards} />,
    );
    expect(spaced).toContain('class="rounded-[14px] flex flex-wrap justify-center"');
    expect(spaced).toContain('gap:0.75rem');
    expect(spaced).toContain('--cols-lg:3');
    expect(spaced).not.toContain('md:grid-cols-3');
    // Auto is new for Cards: the wrapping row, whatever else is set.
    expect(renderToStaticMarkup(<CardsWrapperView cardGrid="auto" cards={cards} />)).toContain(
      'flex-[1_1_18rem]',
    );
  });

  it('Carrier Cards: old layouts as before; an alignment switches to the wrapping row', () => {
    expect(renderToStaticMarkup(<CarrierCardWrapperView cardGrid="2" cards={slots} />)).toContain(
      'class="mb-4 grid grid-cols-1 gap-6 md:grid-cols-2"',
    );
    const centred = renderToStaticMarkup(
      <CarrierCardWrapperView cardGrid="auto" itemsAlign="center" cards={slots} />,
    );
    expect(centred).toContain('class="mb-4 flex flex-wrap justify-center"');
    expect(centred.match(/flex-\[0_1_18rem\]/g)).toHaveLength(2);
  });

  it('Small Carrier Card Grid: its CSS grid until its Layout is used', () => {
    expect(renderToStaticMarkup(<SmallCarrierCardGridView cards={slots} />)).toContain(
      'class="carrierCardGrid"',
    );
    const two = renderToStaticMarkup(
      <SmallCarrierCardGridView layout={{ columns: '2' }} cards={slots} />,
    );
    expect(two).not.toContain('carrierCardGrid');
    expect(two).toContain('class="mb-8 flex flex-wrap justify-start"');
    expect(two).toContain('--cols-lg:2');
  });
});
