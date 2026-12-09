import { describe, expect, it } from 'vitest';

import { exampleText } from './example';

const text = (value: string) => ({ type: 'text', text: value, format: 0, version: 1 });
const rich = (...children: unknown[]) => ({ root: { type: 'root', children } });

const PAGE = {
  id: 4,
  name: 'Car Insurance in Texas',
  slug: 'car-insurance-texas',
  path: '/car-insurance/texas',
  template: 'insurance',
  metaTitle: 'Texas Car Insurance Guide',
  heroSection: {
    heading: 'Cover your car in Texas',
    subheading: 'What drivers need.',
    bgColor: '#fff',
  },
  contentSections: [
    {
      id: 'abc123',
      padding: 'large',
      contentSection: [
        {
          blockType: 'contentSection',
          anchor: 'minimums',
          content: rich(
            { type: 'heading', tag: 'h2', children: [text('State minimums')] },
            { type: 'paragraph', children: [text('Texas requires '), text('30/60/25 liability.')] },
            { type: 'list', children: [{ type: 'listitem', children: [text('Bodily injury')] }] },
            {
              type: 'block',
              fields: {
                blockType: 'faq',
                faqItem: [
                  {
                    id: 'q1',
                    question: 'Is PIP required?',
                    answer: rich({ type: 'paragraph', children: [text('No, but it is offered.')] }),
                  },
                ],
              },
            },
            {
              type: 'block',
              fields: {
                blockType: 'simpleTable',
                title: 'Texas minimums',
                table_data: {
                  thead: [
                    { id: 'h1', value: 'Coverage' },
                    { id: 'h2', value: 'Minimum' },
                  ],
                  tbody: [
                    {
                      id: 'r1',
                      body: [
                        { id: 'c1', value: 'Injury' },
                        { id: 'c2', value: '$30,000' },
                      ],
                    },
                  ],
                },
              },
            },
          ),
          ctaLink: { url: 'https://example.com/quote', label: 'Get a quote' },
        },
      ],
    },
  ],
  createdAt: '2026-12-01T00:00:00.000Z',
};

describe('an example page as text', () => {
  it('keeps headings, paragraphs, lists and block prose in order, and leaves out data', () => {
    expect(exampleText(PAGE)).toBe(
      [
        '# Car Insurance in Texas',
        'Texas Car Insurance Guide',
        '## Cover your car in Texas',
        'What drivers need.',
        '## State minimums',
        'Texas requires 30/60/25 liability.',
        '- Bodily injury',
        'Is PIP required?',
        'No, but it is offered.',
        '## Texas minimums',
        'Coverage | Minimum',
        'Injury | $30,000',
        'Get a quote',
      ].join('\n'),
    );
  });

  it('is cut at a line end within the limit', () => {
    const long = exampleText(PAGE, 80);
    expect(long.length).toBeLessThanOrEqual(82);
    expect(long.endsWith('\n…')).toBe(true);
  });
});
