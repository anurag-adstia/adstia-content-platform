import { describe, expect, it } from 'vitest';

import { makePdf } from '../../test/pdf';
import {
  chunkPages,
  extractDocument,
  pageText,
  withoutRunningLines,
  type PdfRun,
} from './documentText';

describe('chunkPages', () => {
  it('keeps each page in its own chunks, split between paragraphs', () => {
    const para = (n: number) => `Paragraph ${n} ${'word '.repeat(40).trim()}.`;
    const page1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(para).join('\n\n');
    const chunks = chunkPages([page1, 'Short second page.'], 600);
    expect(chunks.every((chunk) => chunk.text.length <= 600)).toBe(true);
    expect(
      chunks
        .filter((chunk) => chunk.page === 1)
        .map((c) => c.text)
        .join('\n'),
    ).toBe([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(para).join('\n'));
    expect(chunks.at(-1)).toEqual({ page: 2, text: 'Short second page.' });
  });

  it('cuts a very long paragraph between sentences, and tidies spaces', () => {
    const long = 'This is one sentence of the plan.   '.repeat(100);
    const chunks = chunkPages([long], 500);
    expect(chunks.length).toBeGreaterThan(5);
    expect(chunks.every((chunk) => chunk.text.length <= 500)).toBe(true);
    expect(chunks[0]!.text.endsWith('plan.')).toBe(true);
    expect(chunks[0]!.text).not.toContain('  ');
  });

  it('leaves out empty pages', () => {
    expect(chunkPages(['', '  \n ', 'Text'])).toEqual([{ page: 3, text: 'Text' }]);
  });
});

describe('extractDocument', () => {
  it('reads a text file as one page', async () => {
    const text = 'Pet insurance covers accidents and illness.\n\nWellness plans are extra.';
    const doc = await extractDocument(Buffer.from(text), 'text/plain');
    expect(doc).toMatchObject({ status: 'ready', pages: 1 });
    expect(doc.chunks[0]!.text).toBe(
      'Pet insurance covers accidents and illness.\nWellness plans are extra.',
    );
  });

  it('reads a PDF page by page', async () => {
    const pdf = makePdf([
      'Deductible options are 250, 500 and 1000 dollars per year.',
      '',
      'Reimbursement is 70, 80 or 90 percent of the vet bill.',
    ]);
    const doc = await extractDocument(pdf, 'application/pdf');
    expect(doc.status).toBe('ready');
    expect(doc.pages).toBe(3);
    expect(doc.chunks.map((chunk) => chunk.page)).toEqual([1, 3]);
    expect(doc.chunks[1]!.text).toContain('90 percent of the vet bill');
  });

  it('marks a PDF without text as no-text', async () => {
    const doc = await extractDocument(makePdf(['', '']), 'application/pdf');
    expect(doc).toEqual({ status: 'no-text', pages: 2, characters: 0, chunks: [] });
  });
});

/** A run on a 800-high page: `line` counts down from the top, 15 points a line. */
const run = (str: string, line: number, x = 70, width = str.length * 5): PdfRun => ({
  str,
  x,
  y: 800 - line * 15,
  width,
  size: 10,
});

describe('pageText', () => {
  it('puts a table drawn after the body text back under its heading', () => {
    const runs = [
      // The body text, as wide as the page, drawn first: it skips the table's place (lines 3–5).
      run('Key facts', 1, 70, 700),
      run('Here are the basics.', 2, 70, 700),
      run('Before you buy', 7, 70, 700),
      run('Ask if you already have it.', 8, 70, 700),
      // The table, drawn last: cell by cell, each cell going back up to its row's top.
      run('Card title', 3),
      run('Card text', 3, 200),
      run('One accident', 4),
      run('First accident', 4, 200),
      run('only.', 5, 200),
      run('Icon', 4, 400),
    ];
    expect(pageText(runs).split('\n')).toEqual([
      'Key facts',
      'Here are the basics.',
      'Card title Card text',
      'One accident First accident',
      'only.',
      'Icon',
      'Before you buy',
      'Ask if you already have it.',
    ]);
  });

  it('keeps side-by-side columns in order', () => {
    const runs = [
      run('Left one', 1),
      run('Left two', 2),
      run('Right one', 1, 400),
      run('Right two', 2, 400),
    ];
    expect(pageText(runs).split('\n')).toEqual(['Left one', 'Left two', 'Right one', 'Right two']);
  });
});

describe('withoutRunningLines', () => {
  it('drops headers and footers that come back on most pages', () => {
    const words = ['one', 'two', 'three', 'four'];
    const pages = [1, 2, 3].map((page) =>
      [
        'Accident Forgiveness',
        `Page ${words[page - 1]} starts here, and its text`,
        `goes on to page ${words[page]}.`,
        `Page ${page} of 3`,
      ].join('\n'),
    );
    // The first page also has the title, the same words as the header.
    pages[0] = `Accident Forgiveness\n${pages[0]}`;
    expect(withoutRunningLines(pages)).toEqual([
      'Accident Forgiveness\nPage one starts here, and its text\ngoes on to page two.',
      'Page two starts here, and its text\ngoes on to page three.',
      'Page three starts here, and its text\ngoes on to page four.',
    ]);
    expect(withoutRunningLines(pages.slice(0, 2))).toEqual(pages.slice(0, 2));
  });
});
