import { describe, expect, it } from 'vitest';

import { getIn, setIn, topKeyOf } from '@/studio/lib/values';

import { homeDoc } from '../fixtures/schema';

const EMBEDDED = 'sections.1.innerSection.1.items.0.content#emb';

describe('getIn / setIn', () => {
  it('reads and writes nested values without changing the original', () => {
    const doc = homeDoc();
    const next = setIn(doc, 'sections.1.innerSection.0.vertical', 'home');
    expect(getIn(next, 'sections.1.innerSection.0.vertical')).toBe('home');
    expect(getIn(doc, 'sections.1.innerSection.0.vertical')).toBe('auto');
    // Untouched parts are shared, so React re-renders only what changed.
    expect(next.sections[0]).toBe(doc.sections[0]);
    expect(next.contentSections).toBe(doc.contentSections);
  });

  it('reaches into a block embedded in rich text', () => {
    const doc = homeDoc();
    const next = setIn(doc, `${EMBEDDED}.vertical`, 'home');
    expect(getIn(next, `${EMBEDDED}.vertical`)).toBe('home');
    expect(getIn(next, `${EMBEDDED}.blockType`)).toBe('logoCarousel');
    expect(getIn(doc, `${EMBEDDED}.vertical`)).toBeUndefined();
    // The text around it is unchanged.
    const children = (
      getIn(next, 'sections.1.innerSection.1.items.0.content') as {
        root: { children: unknown[] };
      }
    ).root.children;
    expect(children[0]).toBe(
      (getIn(doc, 'sections.1.innerSection.1.items.0.content') as { root: { children: unknown[] } })
        .root.children[0],
    );
  });

  it('creates a group that was never saved', () => {
    expect(setIn({ name: 'x' }, 'heroSection.heading', 'Hi')).toEqual({
      name: 'x',
      heroSection: { heading: 'Hi' },
    });
  });

  it('refuses to invent array rows or embedded blocks', () => {
    expect(() => setIn(homeDoc(), 'sections.9.heading', 'x')).toThrow(/No row/);
    expect(() =>
      setIn(homeDoc(), 'sections.1.innerSection.1.items.0.content#nope.vertical', 'x'),
    ).toThrow(/No embedded block/);
  });

  it('knows the top-level field of a path', () => {
    expect(topKeyOf('heroSection.heading')).toBe('heroSection');
    expect(topKeyOf('content#a.b')).toBe('content');
    expect(topKeyOf('name')).toBe('name');
  });
});
