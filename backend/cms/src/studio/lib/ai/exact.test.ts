import { describe, expect, it } from 'vitest';

import {
  checkExact,
  EXACT_PART_CHARS,
  exactParts,
  exactRequests,
  normalized,
  pagesIn,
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
});
