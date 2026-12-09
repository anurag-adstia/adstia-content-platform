import { describe, expect, it } from 'vitest';

import { makePdf } from '../../test/pdf';
import { chunkPages, extractDocument } from './documentText';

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
