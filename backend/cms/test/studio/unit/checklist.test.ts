import type { StudioField, StudioSchema } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import {
  EMPTY_FACTS,
  pageChecks,
  richTextHasContent,
  scanPage,
  selectPathOf,
} from '@/studio/lib/checklist';

/** The page check's rules on a small schema (the real one: checklist.int.test.ts). */

type Data = Record<string, unknown>;

const link = (name: string): StudioField => ({
  type: 'group',
  name,
  fields: [
    {
      type: 'row',
      fields: [
        { type: 'radio', name: 'type' },
        { type: 'checkbox', name: 'newTab' },
      ],
    },
    { type: 'relationship', name: 'reference', relationTo: ['pages', 'authors'] },
    { type: 'text', name: 'url' },
  ],
});

const pages: StudioField[] = [
  { type: 'text', name: 'name' },
  { type: 'text', name: 'metaTitle' },
  { type: 'textarea', name: 'metaDescription' },
  { type: 'text', name: 'hiddenNote', hidden: true },
  { type: 'blocks', name: 'body', blocks: ['contentSection', 'button', 'cardWithLink'] },
];
const schema: StudioSchema = {
  version: 'test',
  pages,
  authors: [],
  siteSettings: [],
  collections: {},
  blocks: {
    contentSection: {
      slug: 'contentSection',
      labels: { singular: 'Content Section', plural: 'Content Sections' },
      fields: [
        { type: 'checkbox', name: 'includeTableContent' },
        { type: 'richText', name: 'content', blocks: ['button'] },
      ],
    },
    button: {
      slug: 'button',
      labels: { singular: 'Button', plural: 'Buttons' },
      fields: [{ type: 'text', name: 'ButtonText' }, link('ButtonUrl')],
    },
    // A link field the site does not render (like a carrier card's "Button URL").
    cardWithLink: {
      slug: 'cardWithLink',
      labels: { singular: 'Card', plural: 'Cards' },
      fields: [{ type: 'text', name: 'ButtonText' }, link('buttonURL')],
    },
  },
};

const text = (value: string) => ({ type: 'text', text: value, format: 0 });
const para = (...children: Data[]) => ({ type: 'paragraph', children });
const root = (...children: Data[]) => ({ root: { type: 'root', children } });
const custom = (url: string, words = 'x') => ({
  type: 'link',
  fields: { linkType: 'custom', url },
  children: [text(words)],
});
const section = (content: Data | null, more: Data = {}) => ({
  id: 's',
  blockType: 'contentSection',
  content,
  ...more,
});

const good = {
  name: 'Page',
  metaTitle: 'A title of a good length for search results',
  metaDescription:
    'A description of a good length that says what the page is about, short enough to show in full in search.',
};
const run = (doc: Data, domains = ['example.com']) => {
  const scan = scanPage(schema, pages, { ...good, ...doc }, domains);
  return { scan, checks: pageChecks(schema, pages, { ...good, ...doc }, scan, EMPTY_FACTS) };
};
const messages = (doc: Data) => run(doc).checks.map((check) => check.message);

describe('link addresses', () => {
  const hrefs = (...urls: string[]) =>
    run({ body: [section(root(para(...urls.map((url) => custom(url, url)))))] });

  it('reports what cannot work, and asks the server only about this site’s pages', () => {
    const { scan, checks } = hrefs(
      '',
      'javascript:alert(1)',
      '#',
      'www.other.com',
      'http://other.com/page',
      'https://other.com/page',
      '//cdn.other.com/x',
      'mailto:hi@example.com',
      'tel:+18005550100',
      '#faq',
      '/files/guide.pdf',
      '/logo.png',
      '/car-insurance/',
      '/api/revalidate',
      'https://www.example.com/quotes?zip=1#top',
    );
    const found = checks.map((check) => `${check.level}: ${check.message}`);
    expect(found).toEqual(
      expect.arrayContaining([
        'problem: A link has no address.',
        'problem: The link “javascript:alert(1)”: “javascript:alert(1)” is not allowed.',
        'warning: The link “#” goes nowhere (#).',
        'problem: The link “www.other.com”: “www.other.com” has no https://, so browsers read it as a page of this site.',
        'warning: The link “http://other.com/page” uses http://: use https:// (“http://other.com/page”).',
      ]),
    );
    expect(checks.filter((check) => check.group === 'links')).toHaveLength(5);
    // Only the site's own pages are looked up: by path, without a trailing slash.
    expect(scan.refs.sitePaths.map((ref) => ref.sitePath)).toEqual(['/car-insurance', '/quotes']);
  });

  it('reports a site path nothing answers', () => {
    const scan = scanPage(
      schema,
      pages,
      { ...good, body: [section(root(para(custom('/gone', 'old'))))] },
      [],
    );
    const checks = pageChecks(schema, pages, good, scan, {
      ...EMPTY_FACTS,
      sitePaths: { '/gone': false },
    });
    expect(checks.map((check) => check.message)).toContain(
      '“/gone” is not a page of this site (and no redirect).',
    );
  });
});

describe('buttons', () => {
  it('a Button with words but nowhere to go is a problem; unused link fields are not checked', () => {
    const found = messages({
      body: [
        {
          id: 'b',
          blockType: 'button',
          ButtonText: 'Get quotes',
          ButtonUrl: { type: 'reference' },
        },
        {
          id: 'c',
          blockType: 'cardWithLink',
          ButtonText: 'Compare',
          buttonURL: { type: 'custom' },
        },
      ],
    });
    expect(found).toContain('The button “Get quotes” has no page or address to go to.');
    expect(found.some((message) => message.includes('Compare'))).toBe(false);
  });

  it('a Button that jumps to an anchor on the page is fine', () => {
    expect(
      messages({
        body: [
          {
            id: 'b',
            blockType: 'button',
            ButtonText: 'Jump',
            ButtonUrl: { type: 'reference', anchor: 'faq' },
          },
          {
            id: 'c',
            blockType: 'button',
            ButtonText: 'Jump',
            ButtonUrl: { type: 'custom', anchor: '#faq' },
          },
        ],
      }),
    ).toEqual([]);
  });

  it('a Button whose link was never set is checked too', () => {
    expect(
      messages({ body: [{ id: 'b', blockType: 'button', ButtonText: 'Go', ButtonUrl: null }] }),
    ).toContain('The button “Go” has no page or address to go to.');
  });

  it('checks a Button inside text, and points at it', () => {
    const embedded = {
      type: 'block',
      fields: {
        id: 'inner',
        blockType: 'button',
        ButtonText: 'Call',
        ButtonUrl: { type: 'custom', url: 'http://example.com/call' },
      },
    };
    const { checks } = run({ body: [section(root(para(text('Text.')), embedded))] });
    expect(checks.find((check) => check.group === 'links')).toMatchObject({
      level: 'warning',
      path: 'body.0.content#inner.ButtonUrl.url',
      select: 'body.0.content#inner',
      where: 'Content Section › Button “Call”',
    });
  });
});

describe('content', () => {
  it('finds placeholder text, but not in fields editors cannot see', () => {
    const found = messages({
      hiddenNote: 'TODO',
      body: [section(root(para(text('Lorem ipsum dolor.')), para(text('Price: [insert price]'))))],
    });
    expect(found).toEqual(['Content has placeholder text (“Lorem ipsum”).']);
  });

  it('does not mistake ordinary words for placeholders', () => {
    expect(
      messages({ body: [section(root(para(text('Our todo list and a placeholder card.'))))] }),
    ).toEqual([]);
  });

  it('knows empty text from text with only an image or a block', () => {
    expect(richTextHasContent(null)).toBe(false);
    expect(richTextHasContent(root(para(text('  '))))).toBe(false);
    expect(richTextHasContent(root({ type: 'upload', value: 1 }))).toBe(true);
    expect(richTextHasContent(root(para(text('Hi'))))).toBe(true);
  });
});

describe('SEO', () => {
  it('measures the title the page will have (the name when there is no SEO title)', () => {
    const found = messages({ metaTitle: '', name: 'N'.repeat(70) });
    expect(found).toContain(
      'The SEO title is 70 characters: search results cut it after about 60.',
    );
    expect(found).toContain('No SEO title: search results show the page name.');
  });
});

describe('where to go', () => {
  it('selects the deepest block or row of a path, or the page', () => {
    expect(selectPathOf('metaTitle')).toBeNull();
    expect(selectPathOf('body.2.heading')).toBe('body.2');
    expect(selectPathOf('body.1.groups.0.contentSection.3.content')).toBe(
      'body.1.groups.0.contentSection.3',
    );
    expect(selectPathOf('body.1.content#abc.faqItem.2.answer')).toBe(
      'body.1.content#abc.faqItem.2',
    );
    expect(selectPathOf('body.1.content#abc.title')).toBe('body.1.content#abc');
  });
});

describe('structured data', () => {
  const articleFields: StudioField[] = [
    { type: 'text', name: 'name' },
    { type: 'upload', name: 'seoImage', relationTo: 'media' },
    { type: 'relationship', name: 'author', relationTo: 'authors', hasMany: true },
    { type: 'blocks', name: 'body', blocks: ['hero', 'faq'] },
  ];
  const articleSchema: StudioSchema = {
    ...schema,
    pages: articleFields,
    blocks: {
      hero: {
        slug: 'hero',
        labels: { singular: 'Hero', plural: 'Heroes' },
        fields: [
          { type: 'text', name: 'heading' },
          { type: 'upload', name: 'image', relationTo: 'media' },
        ],
      },
      faq: {
        slug: 'faq',
        labels: { singular: 'FAQ', plural: 'FAQs' },
        fields: [{ type: 'array', name: 'faqItem', fields: [{ type: 'text', name: 'question' }] }],
      },
    },
  };
  const faq = (id: string) => ({ id, blockType: 'faq', faqItem: [] });
  const checksOf = (doc: Data, structuredData?: { kind: string; organization: boolean | null }) =>
    pageChecks(articleSchema, articleFields, doc, scanPage(articleSchema, articleFields, doc), {
      ...EMPTY_FACTS,
      structuredData,
    }).filter((check) => check.group === 'structuredData');

  it('asks an article for an image (SEO or Hero) and an author', () => {
    const hero = { id: 'h', blockType: 'hero', heading: 'Gap', image: null };
    const bare = checksOf({ body: [hero] }, { kind: 'article', organization: true });
    expect(bare.map((check) => [check.level, check.path])).toEqual([
      ['warning', 'seoImage'],
      ['tip', 'author'],
    ]);
    // A Hero image or an SEO image will do; an author is enough.
    expect(
      checksOf(
        { body: [{ ...hero, image: 4 }], author: [3] },
        { kind: 'article', organization: true },
      ),
    ).toEqual([]);
    expect(checksOf({ seoImage: 5, author: [3] }, { kind: 'article', organization: true })).toEqual(
      [],
    );
    // Not an article: neither is needed.
    expect(checksOf({ body: [hero] }, { kind: 'webPage', organization: true })).toEqual([]);
    // Without the server's answer, nothing is said.
    expect(checksOf({ body: [hero] })).toEqual([]);
  });

  it('reports a site without an organization name, with nowhere on the page to go', () => {
    const [check] = checksOf({}, { kind: 'none', organization: false });
    expect(check).toMatchObject({ level: 'tip', path: '', select: null, where: 'Site settings' });
    expect(checksOf({}, { kind: 'none', organization: null })).toEqual([]);
  });

  it('warns once about a second FAQ, at the second', () => {
    const checks = checksOf({ body: [faq('a'), faq('b'), faq('c')] });
    expect(checks).toHaveLength(1);
    expect(checks[0]).toMatchObject({ level: 'warning', path: 'body.1', select: 'body.1' });
    expect(checksOf({ body: [faq('a')] })).toEqual([]);
  });
});
