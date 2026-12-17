import { describe, expect, it } from 'vitest';

import { anchorsIn, cleanAnchor, isAnchor } from '@/studio/lib/anchors';

import { heading, paragraph, root, text } from '../fixtures/richText';

describe('section anchors (studio-admin.md §22)', () => {
  it('lists block anchors in page order, labelled by their first heading, once each', () => {
    const page = {
      title: 'Car insurance',
      contentSections: [
        {
          blockType: 'contentSections',
          contentSection: [
            {
              blockType: 'contentSection',
              anchor: '#how-it-works',
              content: root(
                paragraph(text('Intro')),
                heading('h2', text('How it '), text('works')),
              ),
            },
            { blockType: 'contentSection', anchor: '', content: root() },
            {
              blockType: 'contentSection',
              anchor: 'faq',
              content: root(paragraph(text('No heading'))),
            },
            { blockType: 'contentSection', anchor: 'how-it-works', content: root() },
          ],
        },
      ],
      // A block embedded in rich text keeps its anchor in its fields.
      intro: root({ type: 'block', fields: { blockType: 'pageSection', anchor: 'more' } }),
      // Only blocks: a stray "anchor" on a plain object (a link's fields) is not a section.
      link: { anchor: 'not-a-section' },
    };
    expect(anchorsIn(page)).toEqual([
      { anchor: 'how-it-works', label: 'How it works' },
      { anchor: 'faq', label: 'faq' },
      { anchor: 'more', label: 'more' },
    ]);
  });

  it('also lists anchors from a block’s Style section (§26)', () => {
    const value = {
      layout: [
        { blockType: 'ctaBox', style: { anchor: ' get-quotes ' } },
        { blockType: 'contentSection', anchor: 'faq', style: { anchor: 'ignored' } },
        { blockType: 'button', style: null },
      ],
    };
    expect(anchorsIn(value).map((item) => item.anchor)).toEqual(['get-quotes', 'faq']);
  });

  it('cleans and checks anchors', () => {
    expect(cleanAnchor('  ##faq ')).toBe('faq');
    expect(cleanAnchor(undefined)).toBe('');
    expect(isAnchor('how-it-works')).toBe(true);
    expect(isAnchor('step_2.a')).toBe(true);
    expect(isAnchor('two words')).toBe(false);
    expect(isAnchor('-start')).toBe(false);
  });
});
