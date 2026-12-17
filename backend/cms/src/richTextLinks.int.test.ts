import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, testPayload } from '../test/helpers';

/**
 * Link addresses in rich text and in link fields (fields/richText.ts, fields/link.ts): kept as
 * typed, tidied, and refused when they would run script.
 */

let payload: Payload;
let site: number;

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'links-site')).id;
});

const text = (value: string) => ({
  type: 'text',
  text: value,
  version: 1,
  format: 0,
  mode: 'normal',
  style: '',
  detail: 0,
});
const link = (url: string) => ({
  type: 'link',
  version: 3,
  fields: { linkType: 'custom', url },
  children: [text('go')],
  direction: null,
  format: '',
  indent: 0,
});
const content = (...links: object[]) => ({
  root: {
    type: 'root',
    version: 1,
    direction: null,
    format: '',
    indent: 0,
    children: [
      { type: 'paragraph', version: 1, direction: null, format: '', indent: 0, children: links },
    ],
  },
});

let count = 0;
const save = (...links: object[]) =>
  payload.create({
    collection: 'pages',
    overrideAccess: true,
    draft: true,
    data: {
      site,
      name: `Links ${++count}`,
      template: 'about',
      body: [{ blockType: 'contentSection', content: content(...links) }],
    } as never,
  });

type Saved = {
  body: { content: { root: { children: { children: { fields: { url: string } }[] }[] } } }[];
};
const urls = (doc: unknown) =>
  (doc as Saved).body[0]!.content.root.children[0]!.children.map((node) => node.fields.url);

describe('rich-text link addresses', () => {
  it('keep relative addresses as typed, and tidy spaces', async () => {
    const doc = await save(
      link('/quote?src=fb.ads'),
      link('/p#faq.2'),
      link('tel:+1 800 555 0100'),
      link('mailto:a@b.co?subject=Hi there'),
      link('https://example.com/a?x=1'),
    );
    expect(urls(doc)).toEqual([
      '/quote?src=fb.ads',
      '/p#faq.2',
      'tel:+18005550100',
      'mailto:a@b.co?subject=Hi%20there',
      'https://example.com/a?x=1',
    ]);
  });

  it('store "#" for an address that would run script, drafts too', async () => {
    const doc = await save(link('javascript:alert(1)'), link('java\tscript:alert(1)'));
    expect(urls(doc)).toEqual(['#', '#']);
  });
});

describe('link field addresses', () => {
  it('store "#" for a script address on a custom link, and keep a safe one', async () => {
    const button = (url: string) => {
      const doc = content();
      doc.root.children = [
        {
          type: 'block',
          version: 2,
          format: '',
          fields: {
            id: `b${++count}`,
            blockType: 'button',
            ButtonText: 'Go',
            ButtonUrl: { type: 'custom', url },
          },
        } as never,
      ];
      return payload.create({
        collection: 'pages',
        overrideAccess: true,
        draft: true,
        data: {
          site,
          name: `Button ${count}`,
          template: 'about',
          body: [{ blockType: 'contentSection', content: doc }],
        } as never,
      });
    };
    const unsafe = (await button('javascript:alert(1)')) as unknown as {
      body: { content: { root: { children: { fields: { ButtonUrl: { url: string } } }[] } } }[];
    };
    expect(unsafe.body[0]!.content.root.children[0]!.fields.ButtonUrl.url).toBe('#');
    const saved = (await button(' /quote?src=fb.ads ')) as unknown as {
      body: { content: { root: { children: { fields: { ButtonUrl: { url: string } } }[] } } }[];
    };
    expect(saved.body[0]!.content.root.children[0]!.fields.ButtonUrl.url).toBe('/quote?src=fb.ads');
  });
});
