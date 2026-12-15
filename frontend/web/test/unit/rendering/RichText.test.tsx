import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { RichText, richTextTable } from '@/components/rich-text/RichText';

/**
 * The HTML must match what storyblok-rich-text-react-renderer produced, so the site's CSS keeps
 * working (docs/architecture/payload-migration-design.md, P2).
 */
type Node = { type: string; [key: string]: unknown };
const text = (value: string, format = 0): Node => ({ type: 'text', text: value, format });
const p = (...children: Node[]): Node => ({ type: 'paragraph', children });
// React 19 adds <link rel="preload"> for images; in a real page it goes into <head>.
const withoutPreloads = (markup: string) => markup.replace(/<link rel="preload"[^>]*\/>/g, '');
const html = (...children: Node[]) =>
  withoutPreloads(renderToStaticMarkup(<RichText value={{ root: { type: 'root', children } }} />));

describe('RichText', () => {
  it('renders nothing for empty values', () => {
    expect(renderToStaticMarkup(<RichText value={null} />)).toBe('');
    expect(html()).toBe('');
  });

  it('drops empty paragraphs, like the Storyblok renderer', () => {
    expect(html(p(), p(text('Hi')), p())).toBe('<p>Hi</p>');
  });

  it('renders headings with their level, defaulting to h2', () => {
    expect(html({ type: 'heading', tag: 'h3', children: [text('A')] })).toBe('<h3>A</h3>');
    expect(html({ type: 'heading', tag: 'bogus', children: [text('A')] })).toBe('<h2>A</h2>');
  });

  it('keeps empty headings, which the Storyblok renderer output too', () => {
    expect(html({ type: 'heading', tag: 'h3', children: [] })).toBe('<h3></h3>');
  });

  it('renders the paragraphs and heading of a "Quick Answer" quote as they are', () => {
    expect(
      html({
        type: 'quote',
        children: [
          { type: 'heading', tag: 'h2', children: [text('Quick Answer')] },
          p(text('a')),
          p(text('b')),
        ],
      }),
    ).toBe('<blockquote><h2>Quick Answer</h2><p>a</p><p>b</p></blockquote>');
  });

  it('renders centre, right and justify alignment; left and none add nothing', () => {
    const at = (format: string, node: Node = p(text('A'))) => html({ ...node, format });
    expect(at('center')).toBe('<p style="text-align:center">A</p>');
    expect(at('right')).toBe('<p style="text-align:right">A</p>');
    expect(at('end')).toBe('<p style="text-align:right">A</p>');
    expect(at('justify')).toBe('<p style="text-align:justify">A</p>');
    expect(at('left')).toBe('<p>A</p>');
    expect(at('')).toBe('<p>A</p>');
    expect(at('center', { type: 'heading', tag: 'h2', children: [text('A')] })).toBe(
      '<h2 style="text-align:center">A</h2>',
    );
    expect(
      html({
        type: 'list',
        listType: 'bullet',
        children: [{ type: 'listitem', format: 'right', children: [text('A')] }],
      }),
    ).toBe('<ul><li style="text-align:right"><p>A</p></li></ul>');
    expect(at('center', { type: 'quote', children: [text('A')] })).toBe(
      '<blockquote style="text-align:center"><p>A</p></blockquote>',
    );
  });

  it('renders text colour as a span around the formatting, as Storyblok did', () => {
    expect(html(p({ ...text('x', 1), style: 'color: #077DFF;' }))).toBe(
      '<p><span style="color:#077DFF"><b>x</b></span></p>',
    );
    expect(html(p({ ...text('y'), style: 'font-size: 2px' }))).toBe('<p>y</p>');
  });

  it('nests text formats in a stable order', () => {
    expect(html(p(text('x', 1 | 2)))).toBe('<p><b><i>x</i></b></p>');
    expect(html(p(text('x', 16)), p(text('y', 64)))).toBe(
      '<p><code>x</code></p><p><sup>y</sup></p>',
    );
  });

  it('wraps list item text in <p>, as Storyblok stored it', () => {
    const list: Node = {
      type: 'list',
      listType: 'bullet',
      children: [
        { type: 'listitem', children: [text('one')] },
        {
          type: 'listitem',
          children: [
            text('two'),
            {
              type: 'list',
              listType: 'number',
              children: [{ type: 'listitem', children: [text('2a')] }],
            },
          ],
        },
      ],
    };
    expect(html(list)).toBe(
      '<ul><li><p>one</p></li><li><p>two</p><ol><li><p>2a</p></li></ol></li></ul>',
    );
  });

  it('shows no bullet on an item that only holds an indented list, and keeps a list start', () => {
    const indented: Node = {
      type: 'list',
      listType: 'bullet',
      children: [
        { type: 'listitem', children: [text('one')] },
        {
          type: 'listitem',
          children: [
            {
              type: 'list',
              listType: 'bullet',
              children: [{ type: 'listitem', children: [text('x')] }],
            },
          ],
        },
      ],
    };
    expect(html(indented)).toBe(
      '<ul><li><p>one</p></li><li style="list-style-type:none"><ul><li><p>x</p></li></ul></li></ul>',
    );
    const fromThree: Node = {
      type: 'list',
      listType: 'number',
      start: 3,
      children: [{ type: 'listitem', children: [text('c')] }],
    };
    expect(html(fromThree)).toBe('<ol start="3"><li><p>c</p></li></ol>');
    expect(html({ ...fromThree, start: 1 })).toBe('<ol><li><p>c</p></li></ol>');
  });

  it('renders links with href and target only (plus rel on new tabs)', () => {
    const custom: Node = {
      type: 'link',
      fields: { linkType: 'custom', url: 'https://example.com', newTab: true },
      children: [text('ext')],
    };
    const internal: Node = {
      type: 'link',
      fields: { linkType: 'internal', doc: { relationTo: 'pages', value: { id: 1, path: '/' } } },
      children: [text('home')],
    };
    expect(html(p(custom, internal))).toBe(
      '<p><a href="https://example.com" target="_blank" rel="noopener noreferrer">ext</a><a href="/">home</a></p>',
    );
  });

  it('adds a page link\'s section anchor, and keeps "#anchor" addresses as they are', () => {
    const link = (fields: Record<string, unknown>): Node => ({
      type: 'link',
      fields,
      children: [text('go')],
    });
    const page = { relationTo: 'pages', value: { id: 1, path: '/car-insurance' } };
    expect(html(p(link({ linkType: 'internal', doc: page, anchor: 'faq' })))).toBe(
      '<p><a href="/car-insurance#faq">go</a></p>',
    );
    expect(html(p(link({ linkType: 'internal', doc: page, anchor: ' #faq ' })))).toBe(
      '<p><a href="/car-insurance#faq">go</a></p>',
    );
    expect(html(p(link({ linkType: 'internal', doc: page, anchor: '' })))).toBe(
      '<p><a href="/car-insurance">go</a></p>',
    );
    expect(html(p(link({ linkType: 'custom', url: '#faq' })))).toBe('<p><a href="#faq">go</a></p>');
  });

  it('never renders a script address as a link target', () => {
    const custom = (url: string): Node => ({
      type: 'link',
      fields: { linkType: 'custom', url },
      children: [text('x')],
    });
    expect(html(p(custom('javascript:alert(1)')))).toBe('<p><a href="#">x</a></p>');
    expect(html(p(custom('java\tscript:alert(1)')))).toBe('<p><a href="#">x</a></p>');
  });

  it('renders tables: a first row of header cells as <thead>, header columns as row headers', () => {
    const cell = (value: string, headerState = 0, extra: Record<string, unknown> = {}): Node => ({
      type: 'tablecell',
      headerState,
      ...extra,
      children: [p(text(value))],
    });
    const row = (...cells: Node[]): Node => ({ type: 'tablerow', children: cells });
    const markup = html({
      type: 'table',
      children: [
        row(cell('Plan', 1), cell('Price', 1)),
        row(cell('Basic', 2), cell('$10', 0, { colSpan: 1 })),
        row(cell('Plus', 2), cell('', 0, { colSpan: 2 })),
      ],
    });
    const plain = markup.replace(/ class="[^"]*"/g, '');
    expect(plain).toBe(
      '<div><div><table>' +
        '<thead><tr><th scope="col"><p>Plan</p></th><th scope="col"><p>Price</p></th></tr></thead>' +
        '<tbody><tr><th scope="row"><p>Basic</p></th><td><p>$10</p></td></tr>' +
        '<tr><th scope="row"><p>Plus</p></th><td colSpan="2"><p></p></td></tr></tbody>' +
        '</table></div></div>',
    );
    expect(markup).toContain('overflow-x-auto');
    // No header row: every row is in the body.
    expect(html({ type: 'table', children: [row(cell('A'))] }).replace(/ class="[^"]*"/g, '')).toBe(
      '<div><div><table><tbody><tr><td><p>A</p></td></tr></tbody></table></div></div>',
    );
    expect(html({ type: 'table', children: [] })).toBe('');
  });

  it('renders quotes, rules, line breaks and uploads', () => {
    expect(
      html(
        { type: 'quote', children: [text('q')] },
        { type: 'horizontalrule' },
        p(text('a'), { type: 'linebreak' }, text('b')),
        { type: 'upload', value: { url: '/media/a.png', alt: 'A' } },
        { type: 'upload', value: 12 },
      ),
    ).toBe(
      '<blockquote><p>q</p></blockquote><hr/><p>a<br/>b</p><p><img src="/media/a.png" loading="lazy" decoding="async" alt="A"/></p>',
    );
  });

  it('shows a placeholder for an embedded block with no renderer (development)', () => {
    const out = html({ type: 'block', fields: { blockType: 'faqSection', id: 'b1' } });
    expect(out).toContain('faqSection');
    expect(out).toContain('has no renderer');
  });

  it('keeps the content of unknown container nodes', () => {
    expect(html({ type: 'mystery', children: [p(text('kept'))] })).toBe('<p>kept</p>');
  });
});

describe('richTextTable', () => {
  const cell = (text: string, extra: Record<string, unknown> = {}) => ({
    type: 'tablecell',
    headerState: 0,
    ...extra,
    children: [
      {
        type: 'paragraph',
        format: extra.align ?? '',
        children: [{ type: 'text', text, format: 0 }],
      },
    ],
  });
  it('keeps each cell’s alignment, header column and spans', () => {
    const value = {
      root: {
        children: [
          {
            type: 'table',
            children: [
              {
                type: 'tablerow',
                children: [cell('H1', { headerState: 1 }), cell('H2', { headerState: 1 })],
              },
              {
                type: 'tablerow',
                children: [
                  cell('Row', { headerState: 2 }),
                  cell('Mid', { align: 'center', colSpan: 2 }),
                ],
              },
            ],
          },
        ],
      },
    };
    const table = richTextTable(value)!;
    expect(table.head).toHaveLength(2);
    expect(table.rows[0]![0]).toMatchObject({ header: true });
    expect(table.rows[0]![1]).toMatchObject({ align: 'center', colSpan: 2 });
    expect(table.rows[0]![1]!.rowSpan).toBeUndefined();
  });
});
