import { describe, expect, it } from 'vitest';

import { checkExact } from './exact';
import { followMarkers, headingKey, markedHeadings } from './markers';
import type { AiPageEditChange } from './types';

const FILE = [
  'Format key: [CARDS] = Illustrated cards, [ACCORDION] = Accordion, [GRAPH] =',
  'Horizontal graph. Everything else is normal text, lists or tables.',
  'H1: Gap Insurance',
  'H2: What gap insurance covers [CARDS]',
  'Gap insurance helps in three main situations.',
  'Card title Card text Icon idea',
  'Total loss Pays what you still owe. Damaged car',
  'Theft Covers the loan balance. Car with a key',
  'H2: Frequently asked questions',
  '[ACCORDION]',
  'H3: Is it required?',
  'No state requires it.',
  'H3: Can I buy it later?',
  'Usually within a year.',
  'H3: How a new car loses value [GRAPH]',
  'Graph title: Value of a $30,000 car',
  'New $30,000',
  'After 1 year $24,000',
  'Disclaimer: Example figures only.',
  'H2: Where to buy [CARDS]',
].join('\n');

const section = (
  kind: Extract<AiPageEditChange, { kind: 'section' }>['section']['kind'],
  heading: string,
  content: Extract<AiPageEditChange, { kind: 'section' }>['content'],
): AiPageEditChange => ({ kind: 'section', section: { kind, heading }, content });

describe('markedHeadings', () => {
  it('finds marked headings, skipping the format key, with a marker wrapped onto its own line', () => {
    const marks = markedHeadings(FILE);
    expect([...marks].map(([key, mark]) => [key, mark.kind, mark.heading])).toEqual([
      ['what gap insurance covers', 'cards', 'What gap insurance covers'],
      ['frequently asked questions', 'accordion', 'Frequently asked questions'],
      ['how a new car loses value', 'barChart', 'How a new car loses value'],
      ['where to buy', 'cards', 'Where to buy'],
    ]);
  });

  it('compares headings without label, marker, case or closing colon', () => {
    expect(headingKey('H2: What Gap Insurance Covers: [CARDS]')).toBe('what gap insurance covers');
  });
});

describe('followMarkers', () => {
  const marks = markedHeadings(FILE);

  it('turns a table the model gave for a [CARDS] heading into cards, by its columns', () => {
    const { changes, notes } = followMarkers(
      [
        section('table', 'What gap insurance covers', {
          paragraphs: ['Gap insurance helps in three main situations.'],
          table: {
            title: '',
            header: ['Card title', 'Card text', 'Icon idea'],
            rows: [
              ['Total loss', 'Pays what you still owe.', 'Damaged car'],
              ['Theft', 'Covers the loan balance.', 'Car with a key'],
            ],
          },
        }),
      ],
      marks,
      false,
    );
    expect(changes[0]).toEqual(
      section('cards', 'What gap insurance covers', {
        paragraphs: ['Gap insurance helps in three main situations.'],
        cards: [
          { title: 'Total loss', text: 'Pays what you still owe.', icon: 'Damaged car' },
          { title: 'Theft', text: 'Covers the loan balance.', icon: 'Car with a key' },
        ],
      }),
    );
    expect(notes.join(' ')).toMatch(/Laid out as the brief marks it.*What gap insurance covers/);
    // The words are still the file's.
    expect(checkExact(changes, FILE).missing.flat()).toEqual([]);
  });

  it('turns "### " sub-headings into accordion items, and an FAQ too', () => {
    const fromText = followMarkers(
      [
        section('text', 'Frequently asked questions', {
          paragraphs: [
            '### Is it required?',
            'No state requires it.',
            '### Can I buy it later?',
            'Usually within a year.',
          ],
        }),
      ],
      marks,
      false,
    );
    expect(fromText.changes[0]).toEqual(
      section('accordion', 'Frequently asked questions', {
        paragraphs: [],
        accordion: [
          { title: 'Is it required?', text: 'No state requires it.' },
          { title: 'Can I buy it later?', text: 'Usually within a year.' },
        ],
      }),
    );
    const fromFaq = followMarkers(
      [
        section('faq', 'Frequently asked questions', {
          paragraphs: [],
          faq: [
            { question: 'Is it required?', answer: 'No state requires it.' },
            { question: 'Can I buy it later?', answer: 'Usually within a year.' },
          ],
        }),
      ],
      marks,
      false,
    );
    expect(fromFaq.changes[0]).toMatchObject({ section: { kind: 'accordion' } });
  });

  it('turns a label and value table into bars, with the graph title and the disclaimer', () => {
    const { changes } = followMarkers(
      [
        section('table', 'How a new car loses value', {
          paragraphs: ['Graph title: Value of a $30,000 car', 'Disclaimer: Example figures only.'],
          table: {
            title: '',
            header: ['Bar label', 'Value'],
            rows: [
              ['New', '$30,000'],
              ['After 1 year', '$24,000'],
            ],
          },
        }),
      ],
      marks,
      false,
    );
    expect(changes[0]).toEqual(
      section('barChart', 'How a new car loses value', {
        paragraphs: [],
        barChart: {
          title: 'Value of a $30,000 car',
          bars: [
            { label: 'New', value: '$30,000' },
            { label: 'After 1 year', value: '$24,000' },
          ],
          footnote: 'Disclaimer: Example figures only.',
        },
      }),
    );
  });

  it('leaves right sections and unmarked ones alone', () => {
    const right = section('cards', 'What gap insurance covers', {
      paragraphs: [],
      cards: [{ title: 'A', text: 'B', icon: '' }],
    });
    const other = section('table', 'Prices', {
      paragraphs: [],
      table: { title: '', header: ['A', 'B'], rows: [['1', '2']] },
    });
    const result = followMarkers([right, other], marks, false);
    expect(result.changes).toEqual([right, other]);
    expect(result.notes).toEqual([]);
  });

  it('says what it could not rearrange, and which marked headings have no section', () => {
    const { changes, notes } = followMarkers(
      [section('text', 'Where to buy', { paragraphs: ['Only one plain paragraph.'] })],
      marks,
    );
    expect(changes[0]).toMatchObject({ section: { kind: 'text' } });
    expect(notes.join(' ')).toMatch(/could not be rearranged: “Where to buy” \(cards\)/);
    expect(notes.join(' ')).toMatch(
      /not laid out as a section of its own: .*“What gap insurance covers”/,
    );
  });

  it('changes nothing when the file has no markers', () => {
    const change = section('table', 'X', { paragraphs: ['p'] });
    expect(followMarkers([change], markedHeadings('H2: X\nplain text'))).toEqual({
      changes: [change],
      notes: [],
    });
  });
});
