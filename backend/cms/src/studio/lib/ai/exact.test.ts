import { describe, expect, it } from 'vitest';

import {
  checkExact,
  contentLines,
  EXACT_PART_CHARS,
  exactParts,
  exactRequests,
  normalized,
  pagesIn,
  pageSettingTexts,
} from './exact';
import { mockExact } from './mock-edit';
import { editPrompt } from './openrouter';
import type { AiPageEditChange, AiPageEditRequest } from './types';

const FILE = [
  'Texas SR-22 Rules',
  'You must keep the SR-22 for 2 years from the date of conviction.',
  '• Your insurer files an SR-26 if coverage lapses.',
  'The Texas DPS then suspends your license.',
].join('\n');

const section = (heading: string, paragraphs: string[]): AiPageEditChange => ({
  kind: 'section',
  section: { kind: 'text', heading },
  content: { paragraphs },
});

describe('normalized', () => {
  it('ignores spacing, curly quotes, dashes and wrapped words', () => {
    expect(normalized('It’s  “2 years”—from   con-\nviction')).toBe(
      `It's "2 years"-from conviction`,
    );
  });
});

describe('checkExact', () => {
  it('finds every piece copied from the file, and how much of it they hold', () => {
    const check = checkExact(
      [
        section('Texas SR-22 Rules', [
          'You must keep the SR-22 for 2 years from the date of conviction.',
          '- Your insurer files an SR-26 if coverage lapses.',
          'The Texas DPS then suspends your license.',
        ]),
      ],
      FILE,
    );
    expect(check).toMatchObject({ matched: 4, total: 4, missing: [[]] });
    expect(check.coverage).toBeGreaterThan(0.97);
  });

  it('names reworded or invented pieces, and a file only partly used', () => {
    const check = checkExact(
      [
        section('What You Need to Know', [
          'You must keep the SR-22 for two years after your conviction.',
          'The Texas DPS then suspends your license.',
        ]),
      ],
      FILE,
    );
    expect(check.matched).toBe(1);
    expect(check.missing[0]).toEqual([
      'What You Need to Know',
      'You must keep the SR-22 for two years after your conviction.',
    ]);
    expect(check.coverage).toBeLessThan(0.4);
  });

  it('checks FAQs and tables piece by piece', () => {
    const faq: AiPageEditChange = {
      kind: 'section',
      section: { kind: 'faq', heading: 'Texas SR-22 Rules' },
      content: {
        paragraphs: [],
        faq: [
          { question: 'Texas SR-22 Rules', answer: 'The Texas DPS then suspends your license.' },
        ],
      },
    };
    expect(checkExact([faq], FILE)).toMatchObject({ matched: 3, total: 3 });
  });
});

describe('pages and parts', () => {
  it('reads the pages an instruction names', () => {
    expect(pagesIn('Lay out the file')).toBeNull();
    expect([...pagesIn('only pages 2-4 please')!]).toEqual([2, 3, 4]);
    expect([...pagesIn('page 7 and pages 9 to 10')!]).toEqual([7, 9, 10]);
    expect([...pagesIn('pages 5–3')!]).toEqual([3, 4, 5]);
  });

  it('splits the file into parts of about 5 pages, keeping page numbers', () => {
    const chunks = Array.from({ length: 12 }, (_, i) => ({ page: i + 1, text: 'x'.repeat(2000) }));
    const parts = exactParts(chunks, null);
    expect(parts.map(({ from, to }) => [from, to])).toEqual([
      [1, 5],
      [6, 10],
      [11, 12],
    ]);
    expect(parts.every((part) => part.text.length <= EXACT_PART_CHARS)).toBe(true);
    expect(exactParts(chunks, new Set([3, 4]))).toEqual([
      { from: 3, to: 4, text: `${'x'.repeat(2000)}\n\n${'x'.repeat(2000)}` },
    ]);
    expect(exactRequests(24_000)).toBe(2);
    expect(exactRequests(10)).toBe(1);
  });
});

describe('the prompt and the sample AI', () => {
  const request: AiPageEditRequest = {
    instruction: 'Make the Q&A an FAQ',
    scope: 'Whole page',
    page: { name: 'P', type: 'insurance', heading: '', description: '' },
    texts: [
      { id: 't1', label: 'Heading', place: 'Hero', text: 'Old', multiline: false, heading: true },
    ],
    canAddSections: true,
    exact: { part: 1, parts: 2, pages: 'pages 1–5' },
  };

  it('asks for the file word for word, and sends none of the page texts', () => {
    const prompt = editPrompt(request);
    expect(prompt).toMatch(/word for word/);
    expect(prompt).toMatch(/Do not\s+reword/);
    expect(prompt).toContain('part 1 of 2');
    expect(prompt).not.toContain('"Old"');
    expect(editPrompt({ ...request, exact: { ...request.exact!, part: 2 } })).toContain(
      '"questions" must be empty.',
    );
  });

  it('the sample AI lays the file out exactly', () => {
    const answer = mockExact({
      blocks: [{ kind: 'reference', label: 'Attached file: f.pdf, page 1', text: FILE }],
      used: [],
    });
    const check = checkExact(answer.changes, FILE);
    expect(check.matched).toBe(check.total);
    expect(check.coverage).toBeGreaterThan(0.97);
  });

  it("follows the file's format markers, and never copies them", () => {
    const prompt = editPrompt(request);
    expect(prompt).toMatch(/\[CARDS\] means a\s+"cards" section/);
    expect(prompt).toMatch(/\[ACCORDION\] an\s+"accordion" section/);
    expect(prompt).toMatch(/\[GRAPH\] a "barChart" section/);
    expect(prompt).toMatch(/never copy the\s+marker/);
    const answer = mockExact({
      blocks: [
        { kind: 'reference', label: 'Attached file: f.pdf', text: 'Key facts [CARDS]\nOne fact.' },
      ],
      used: [],
    });
    expect(answer.changes[0]).toMatchObject({ section: { heading: 'Key facts' } });
  });
});

describe('cards, accordions and bar charts, word for word', () => {
  const file = [
    'Key facts',
    'Usually one accident GEICO forgives your first accident only. Number one in a circle',
    'Can I add it after an accident? Not to cover that accident.',
    'Example yearly premium Before the accident $2,000 40% surcharge $2,800',
    'This is not a quote.',
  ].join('\n');

  it('checks every card, item and bar against the file', () => {
    const change: AiPageEditChange = {
      kind: 'section',
      section: { kind: 'cards', heading: 'Key facts' },
      content: {
        paragraphs: [],
        cards: [
          {
            title: 'Usually one accident',
            text: 'GEICO forgives your first accident only.',
            icon: 'Number one in a circle',
          },
        ],
        accordion: [
          { title: 'Can I add it after an accident?', text: 'Not to cover that accident.' },
        ],
        barChart: {
          title: 'Example yearly premium',
          bars: [
            { label: 'Before the accident', value: '$2,000' },
            { label: '40% surcharge', value: '$2,900' },
          ],
          footnote: 'This is not a quote.',
        },
      },
    };
    const check = checkExact([change], file);
    expect(check.total).toBe(12);
    expect(check.missing[0]).toEqual(['$2,900']);
  });
});

describe('a brief laid out word for word', () => {
  const brief = [
    'Page setup',
    'Title tag Accident Forgiveness: How It Works | Affordable Plans',
    'URL slug /car-insurance/types/accident-forgiveness',
    'Format key: [CARDS] = Illustrated cards, [GRAPH] =',
    'Horizontal graph. Everything else is normal text.',
    'H1: Accident Forgiveness: How It Works',
    'One crash can raise your bill for years.',
    'H2: Quick answer',
    'Accident forgiveness stops the first increase. It doesn’t erase the accident from your',
    'driving record.',
    'H3: Earned vs. purchased',
    '1. Ask if you already have it.',
    '2. Compare quotes.',
  ].join('\n');

  const changes: AiPageEditChange[] = [
    { kind: 'text', id: 't1', text: 'Accident Forgiveness: How It Works | Affordable Plans' },
    { kind: 'text', id: 't2', text: 'Accident Forgiveness: How It Works' },
    { kind: 'text', id: 't3', text: 'One crash can raise your bill for years.' },
    section('Quick answer', [
      "Accident forgiveness stops the first increase. It doesn't erase the accident from your driving record.",
      '### Earned vs. purchased',
      '1. Ask if you already have it.',
      '2. Compare quotes.',
    ]),
  ];

  it('matches page texts, sub-headings and list items, and leaves layout labels out', () => {
    const check = checkExact(changes, brief);
    expect(check.missing).toEqual([[], [], [], []]);
    expect(check.matched).toBe(check.total);
    // Only what is really left out: the slug line. Labels, the format key and "Page setup" are
    // not content, or too short to list.
    expect(check.unused).toEqual(['URL slug /car-insurance/types/accident-forgiveness']);
    expect(check.coverage).toBeGreaterThan(0.8);
    expect(contentLines(brief)).not.toContain('Horizontal graph. Everything else is normal text.');
  });

  it('finds a paragraph whose sentences have other text between them in the file', () => {
    const file = 'First sentence here. A table cell. Second sentence here.';
    expect(
      checkExact([section('S', ['First sentence here. Second sentence here.'])], file).missing,
    ).toEqual([[]]);
    expect(
      checkExact([section('S', ['Second sentence here. First sentence here.'])], file).missing[0],
    ).toHaveLength(1);
  });

  it('flags a page text that is not in the file', () => {
    const check = checkExact([{ kind: 'text', id: 't1', text: 'A better title' }], brief);
    expect(check.missing).toEqual([['A better title']]);
  });

  it('offers only the SEO title and description and the hero heading and subheading', () => {
    const text = (id: string, label: string, place: string) => ({
      id,
      label,
      place,
      text: '',
      multiline: false,
      heading: false,
    });
    expect(
      pageSettingTexts([
        text('t1', 'Name', 'Page'),
        text('t2', 'Heading', 'Content › Hero'),
        text('t3', 'Subheading', 'Content › Hero'),
        text('t4', 'Label', 'Content › Hero › ZIP code form 1'),
        text('t5', 'Meta Title', 'SEO'),
        text('t6', 'Meta Description', 'SEO'),
        text('t7', 'Title', 'Content › Page Section 1'),
      ]).map((t) => t.id),
    ).toEqual(['t2', 't3', 't5', 't6']);
  });

  it('tells the AI which page texts it may set, and keeps lists as lists', () => {
    const request: AiPageEditRequest = {
      instruction: 'Build the page',
      scope: 'Whole page',
      page: { name: 'P', type: 'insurance', heading: '', description: '' },
      texts: [
        {
          id: 't5',
          label: 'Meta Title',
          place: 'SEO',
          text: 'Old',
          multiline: false,
          heading: false,
          maxLength: 60,
        },
      ],
      canAddSections: true,
      exact: { part: 1, parts: 1, pages: 'pages 1–7' },
    };
    const prompt = editPrompt(request);
    expect(prompt).toContain(
      'Page texts you may set: [{"id":"t5","label":"Meta Title","place":"SEO","maxLength":60}]',
    );
    expect(prompt).not.toContain('"Old"');
    expect(prompt).toMatch(/starting with "- "/);
    expect(prompt).toMatch(/never as plain paragraphs/);
    expect(editPrompt({ ...request, texts: [] })).toContain("Change none of the page's own texts.");
  });
});
