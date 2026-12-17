import { describe, expect, it } from 'vitest';

import { hasRichText, richTextHeading } from '@/lib/content/richText';

const doc = (...children: unknown[]) => ({ root: { type: 'root', children } });
const text = (value: string) => ({ type: 'text', text: value });

describe('richTextHeading', () => {
  it('returns the text of the first top-level h2, including linked text', () => {
    const value = doc(
      { type: 'heading', tag: 'h3', children: [text('Not this')] },
      {
        type: 'heading',
        tag: 'h2',
        children: [text('What is '), { type: 'link', children: [text('gap')] }, text('?')],
      },
      { type: 'heading', tag: 'h2', children: [text('Second')] },
    );
    expect(richTextHeading(value)).toBe('What is gap?');
  });

  it('is null without an h2', () => {
    expect(richTextHeading(doc({ type: 'paragraph', children: [text('x')] }))).toBeNull();
    expect(richTextHeading(null)).toBeNull();
  });
});

describe('hasRichText', () => {
  it('is false for empty values', () => {
    expect(hasRichText(null)).toBe(false);
    expect(hasRichText(doc())).toBe(false);
    expect(hasRichText(doc({ type: 'paragraph', children: [] }))).toBe(true);
  });
});
