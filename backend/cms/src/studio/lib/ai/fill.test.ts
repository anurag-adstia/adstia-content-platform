import { describe, expect, it } from 'vitest';

import { richParagraphs, withParagraphText } from './edit';
import { fillBatches, mockFill, tidyFill } from './fill';
import type { AiEditText } from './types';

const text = (value: string, format = 0) => ({ type: 'text', text: value, format, version: 1 });
const rich = (...children: unknown[]) => ({ root: { type: 'root', children } });

const VALUE = rich(
  { type: 'heading', tag: 'h2', children: [text('Costs')] },
  { type: 'paragraph', children: [text('Rates vary '), text('by state.')] },
  { type: 'paragraph', children: [text('Mixed '), text('bold', 1)] },
  { type: 'paragraph', children: [text('See '), { type: 'link', children: [text('quotes')] }] },
  {
    type: 'list',
    children: [
      { type: 'listitem', children: [text('Liability')] },
      { type: 'listitem', children: [text('Collision', 1)] },
    ],
  },
  { type: 'paragraph', children: [] },
);

describe('paragraphs AI may rewrite in a template', () => {
  it('are plain paragraphs and list items; mixed formatting, links and empty ones stay', () => {
    expect(richParagraphs(VALUE)).toEqual([
      { index: 1, item: null, text: 'Rates vary by state.' },
      { index: 4, item: 0, text: 'Liability' },
      { index: 4, item: 1, text: 'Collision' },
    ]);
  });

  it('are replaced keeping the first text’s formatting, and not when they changed', () => {
    const next = withParagraphText(VALUE, 4, 1, 'Collision', 'Comprehensive')!;
    const item = (next.root as { children: { children: { children: unknown[] }[] }[] }).children[4]!
      .children[1]!.children;
    expect(item).toEqual([text('Comprehensive', 1)]);
    expect(withParagraphText(VALUE, 1, null, 'Rates vary by state.', 'New.')).not.toBeNull();
    expect(withParagraphText(VALUE, 1, null, 'Something else', 'New.')).toBeNull();
    expect(withParagraphText(VALUE, 2, null, 'Mixed bold', 'New.')).toBeNull();
  });
});

const T = (id: string, value: string, extra: Partial<AiEditText> = {}): AiEditText => ({
  id,
  label: 'Paragraph',
  place: 'Content',
  text: value,
  multiline: true,
  heading: false,
  ...extra,
});

describe('template fill', () => {
  it('sends long templates in batches, in order', () => {
    const texts = Array.from({ length: 130 }, (_, i) => T(`t${i + 1}`, 'x'.repeat(100)));
    const batches = fillBatches(texts);
    expect(batches.map((batch) => batch.length)).toEqual([60, 60, 10]);
    expect(batches.flat()).toEqual(texts);
    const big = [T('t1', 'a'.repeat(11_000)), T('t2', 'b'.repeat(2_000)), T('t3', 'c')];
    expect(fillBatches(big).map((batch) => batch.map((t) => t.id))).toEqual([['t1'], ['t2', 't3']]);
  });

  it('keeps only answers it can use', () => {
    const sent = [
      T('t1', 'Old'),
      T('t2', 'Title', { multiline: false, maxLength: 10 }),
      T('t3', 'Heading', { multiline: false, heading: true }),
    ];
    expect(
      tidyFill(
        {
          texts: [
            { id: 't1', text: '  New  text\n\nTwo. ' },
            { id: 't1', text: 'again' },
            { id: 't9', text: 'unknown' },
            { id: 't2', text: 'Way  too long for a ten character limit' },
            { id: 't3', text: '  New   heading ' },
            { id: 't3' },
          ],
        },
        sent,
      ),
    ).toEqual([
      { id: 't1', text: 'New  text\n\nTwo.' },
      { id: 't3', text: 'New heading' },
    ]);
    expect(tidyFill(null, sent)).toEqual([]);
  });

  it('the sample changes the name, hero heading and SEO texts only', () => {
    const answer = mockFill({
      brief: {
        topic: 'pet insurance for cats',
        audience: '',
        keywords: [],
        tone: 'Friendly',
        template: 'insurance',
      },
      template: 'Dog insurance',
      texts: [
        T('t1', 'Dog insurance', { label: 'Name', multiline: false }),
        T('t2', 'Cover your dog', { label: 'Heading', place: 'Hero Section', heading: true }),
        T('t3', 'A paragraph.'),
      ],
      part: { index: 1, of: 1 },
    });
    expect(answer.texts.map((item) => item.id)).toEqual(['t1', 't2']);
    expect(answer.texts[0]!.text).toMatch(/Cats/);
  });
});
