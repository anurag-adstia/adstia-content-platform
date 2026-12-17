import { describe, expect, it } from 'vitest';

import { opensNewTab, storyblokToLexical } from './richtext';

/** Storyblok rich text → Lexical (scripts/migrate-storyblok/richtext.ts). */

const GEICO = { collection: 'carrier-pages', id: 7 };

const convert = (content: unknown[]) => {
  const warnings: string[] = [];
  const value = storyblokToLexical(
    { content: content as never },
    {
      convertBlok: (blok) => ({ blockType: blok.component, title: blok.title }),
      resolveStory: (uuid) => (uuid === 'geico-uuid' ? GEICO : undefined),
      resolvePath: (path) => (path.replace(/^\/|\/$/g, '') === 'car-insurance' ? GEICO : undefined),
      resolveMedia: (asset) =>
        asset.filename === 'https://a.storyblok.com/f/1/x.png' ? 42 : undefined,
      warn: (message) => warnings.push(message),
    },
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test inspection
  return { children: value.root.children as any[], warnings };
};

const text = (value: string, marks?: unknown[]) => ({
  type: 'text',
  text: value,
  ...(marks ? { marks } : {}),
});

describe('storyblokToLexical', () => {
  it('keeps formats and text colour, and drops colours that change nothing', () => {
    const { children } = convert([
      {
        type: 'paragraph',
        attrs: { textAlign: 'center' },
        content: [
          text('blue', [{ type: 'textStyle', attrs: { color: '#077DFF' } }, { type: 'bold' }]),
          text(' plain', [{ type: 'textStyle', attrs: { color: '' } }]),
          text(' inherit', [
            { type: 'textStyle', attrs: { color: 'inherit' } },
            { type: 'italic' },
          ]),
        ],
      },
    ]);
    expect(children[0]).toMatchObject({ type: 'paragraph', format: 'center' });
    expect(children[0].children).toMatchObject([
      { type: 'text', text: 'blue', format: 1, style: 'color: #077DFF;' },
      { type: 'text', text: ' plain', format: 0, style: '' },
      { type: 'text', text: ' inherit', format: 2, style: '' },
    ]);
  });

  it('groups linked text into one link node; story links become internal links', () => {
    const link = {
      type: 'link',
      attrs: { linktype: 'story', uuid: 'geico-uuid', href: '/x', target: '_blank' },
    };
    const { children } = convert([
      {
        type: 'paragraph',
        content: [text('Gei', [link]), text('co', [link, { type: 'bold' }]), text(' rocks')],
      },
    ]);
    const [anchor, rest] = children[0].children;
    expect(anchor).toMatchObject({
      type: 'link',
      fields: {
        linkType: 'internal',
        newTab: true,
        doc: { relationTo: 'carrier-pages', value: 7 },
      },
    });
    expect((anchor.children as unknown[]).length).toBe(2);
    expect(rest).toMatchObject({ type: 'text', text: ' rocks' });
  });

  it('links to a story whose ID is gone by its path, else keeps the URL', () => {
    const { children, warnings } = convert([
      {
        type: 'paragraph',
        content: [
          text('a', [
            { type: 'link', attrs: { linktype: 'story', uuid: 'old', href: '/car-insurance' } },
          ]),
          text('b', [
            { type: 'link', attrs: { linktype: 'story', uuid: 'gone', href: '/nowhere' } },
          ]),
          text('c', [{ type: 'link', attrs: { linktype: 'url', href: 'https://x.com' } }]),
        ],
      },
    ]);
    expect((children[0].children as Record<string, unknown>[]).map((n) => n.fields)).toEqual([
      { linkType: 'internal', newTab: false, doc: { relationTo: 'carrier-pages', value: 7 } },
      { linkType: 'custom', newTab: false, url: '/nowhere' },
      { linkType: 'custom', newTab: false, url: 'https://x.com' },
    ]);
    expect(warnings).toHaveLength(2);
  });

  it('converts headings, nested lists, quotes, rules, emoji and line breaks', () => {
    const { children, warnings } = convert([
      { type: 'heading', attrs: { level: 3 }, content: [text('Title')] },
      {
        type: 'ordered_list',
        attrs: { order: 1 },
        content: [
          {
            type: 'list_item',
            content: [
              { type: 'paragraph', content: [text('one'), { type: 'hard_break' }, text('two')] },
              {
                type: 'bullet_list',
                content: [
                  { type: 'list_item', content: [{ type: 'paragraph', content: [text('a')] }] },
                ],
              },
            ],
          },
        ],
      },
      {
        type: 'blockquote',
        content: [
          { type: 'paragraph', content: [text('q1')] },
          { type: 'paragraph', content: [text('q2')] },
        ],
      },
      { type: 'horizontal_rule' },
      { type: 'paragraph', content: [{ type: 'emoji', attrs: { emoji: '✅' } }] },
    ]);
    expect(children.map((n) => n.type)).toEqual([
      'heading',
      'list',
      'quote',
      'horizontalrule',
      'paragraph',
    ]);
    expect(children[0]).toMatchObject({ tag: 'h3' });
    expect(children[1]).toMatchObject({ listType: 'number', tag: 'ol' });
    // An item with a paragraph and a nested list keeps both, so it renders <p> then <ul>.
    const item = children[1].children[0];
    expect((item.children as Record<string, unknown>[]).map((n) => n.type)).toEqual([
      'paragraph',
      'list',
    ]);
    expect(item.children[0].children.map((n: { type: string }) => n.type)).toEqual([
      'text',
      'linebreak',
      'text',
    ]);
    // A one-paragraph item keeps its text directly (Lexical's own shape).
    expect(item.children[1].children[0].children).toMatchObject([{ type: 'text', text: 'a' }]);
    // A quote with two paragraphs keeps them as paragraphs.
    expect(children[2].children).toMatchObject([
      { type: 'paragraph', children: [{ text: 'q1' }] },
      { type: 'paragraph', children: [{ text: 'q2' }] },
    ]);
    expect(children[4].children).toMatchObject([{ type: 'text', text: '✅' }]);
    expect(warnings).toEqual([]);
  });

  it('turns bloks into block nodes and images into uploads', () => {
    const { children } = convert([
      { type: 'blok', attrs: { body: [{ _uid: 'u1', component: 'faq', title: 'FAQ' }] } },
      {
        type: 'paragraph',
        content: [{ type: 'image', attrs: { src: 'https://a.storyblok.com/f/1/x.png' } }],
      },
    ]);
    expect(children[0]).toEqual({
      type: 'block',
      version: 2,
      format: '',
      fields: { blockName: '', blockType: 'faq', title: 'FAQ', id: 'u1' },
    });
    expect(children[1]).toMatchObject({ type: 'upload', relationTo: 'media', value: 42 });
  });

  it('keeps a heading inside a quote as a heading', () => {
    const { children, warnings } = convert([
      {
        type: 'blockquote',
        content: [
          { type: 'heading', attrs: { level: 2 }, content: [text('Quick Answer')] },
          { type: 'paragraph', content: [text('PIP pays medical bills.')] },
        ],
      },
    ]);
    expect(children[0].type).toBe('quote');
    expect(children[0].children).toMatchObject([
      { type: 'heading', tag: 'h2', children: [{ text: 'Quick Answer' }] },
      { type: 'paragraph', children: [{ text: 'PIP pays medical bills.' }] },
    ]);
    expect(warnings).toEqual([]);
  });

  it('keeps a one-paragraph quote as plain quote text', () => {
    const { children } = convert([
      { type: 'blockquote', content: [{ type: 'paragraph', content: [text('Just this.')] }] },
    ]);
    expect(children[0]).toMatchObject({
      type: 'quote',
      children: [{ type: 'text', text: 'Just this.' }],
    });
  });

  it('opens named windows such as _new in a new tab', () => {
    expect(['_blank', '_new', 'help'].map(opensNewTab)).toEqual([true, true, true]);
    expect(['', '_self', '_parent', '_top', undefined].map(opensNewTab)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('drops empty list items, which Storyblok did not show', () => {
    const { children } = convert([
      {
        type: 'bullet_list',
        content: [
          { type: 'list_item', content: [{ type: 'paragraph', content: [text('a')] }] },
          { type: 'list_item', content: [{ type: 'paragraph', attrs: { textAlign: null } }] },
        ],
      },
    ]);
    expect(children[0].children).toMatchObject([{ type: 'listitem', value: 1 }]);
    expect(children[0].children).toHaveLength(1);
  });
});
