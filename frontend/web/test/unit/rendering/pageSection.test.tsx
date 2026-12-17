import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { BlockData } from '@/components/blocks/types';
import { initialTab, PageSectionBlock } from '@/components/blocks/sections';

const section = (fields: Partial<BlockData<'pageSection'>>) =>
  renderToStaticMarkup(
    <PageSectionBlock
      block={{ blockType: 'pageSection', title: 'T', innerSection: [], ...fields }}
      context={{}}
    />,
  );

describe('Page Section inner blocks and the Tabs default (studio-admin.md §28)', () => {
  it('stacks inner blocks as before until its Layout is set', () => {
    expect(section({})).toContain('class="flex flex-col flex-wrap overflow-hidden"');
    const html = section({ cardGrid: '2', gap: 'small', itemsAlign: 'center' });
    expect(html).toContain('class="flex flex-wrap justify-center"');
    expect(html).toContain('gap:0.75rem');
    expect(html).not.toContain('flex flex-col flex-wrap overflow-hidden');
  });

  it('opens the chosen tab when it exists, else the first', () => {
    expect(initialTab(null, 3)).toBe(0);
    expect(initialTab(1, 3)).toBe(0);
    expect(initialTab(2, 3)).toBe(1);
    expect(initialTab(3, 3)).toBe(2);
    expect(initialTab(4, 3)).toBe(0);
    expect(initialTab(0, 3)).toBe(0);
  });
});
