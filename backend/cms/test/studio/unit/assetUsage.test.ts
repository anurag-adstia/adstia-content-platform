import type { StudioSchema } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import {
  confirmsDelete,
  listOfShape,
  savedUsesMedia,
  sortUsers,
  usageSummary,
  usersOf,
  usesMedia,
  type DocCopies,
} from '@/studio/lib/assetUsage';
import { listShape } from '@/studio/lib/clipboard';

import { homeDoc, schema as base } from '../fixtures/schema';

/** The fixture with upload fields where the real schema has them. */
const schema: StudioSchema = {
  ...base,
  authors: [...base.authors, { type: 'upload', name: 'photo', relationTo: 'media' }],
  siteSettings: [
    {
      type: 'group',
      name: 'navigation',
      fields: [{ type: 'upload', name: 'logo', relationTo: 'media' }],
    },
  ],
  blocks: {
    ...base.blocks,
    logoCarousel: {
      ...base.blocks.logoCarousel,
      fields: [
        ...base.blocks.logoCarousel.fields,
        {
          type: 'array',
          name: 'logos',
          fields: [{ type: 'upload', name: 'image', relationTo: 'media' }],
        },
      ],
    },
  },
};

/** The home page with file `id` in a logo carousel inside a Tabs block's rich text. */
const withEmbeddedLogo = (id: number) => {
  const doc = homeDoc() as Record<string, unknown>;
  const sections = doc.sections as Record<string, unknown>[];
  const tabs = (sections[1].innerSection as Record<string, unknown>[])[1];
  const content = (tabs.items as Record<string, unknown>[])[0].content as {
    root: { children: Record<string, unknown>[] };
  };
  content.root.children[1] = {
    type: 'block',
    fields: { id: 'emb', blockType: 'logoCarousel', logos: [{ id: 'l0', image: id }] },
  };
  return doc;
};

const imageInText = (id: number) => ({
  ...homeDoc(),
  contentSections: [
    {
      id: 'c0',
      blocks: [
        {
          blockType: 'tabs',
          items: [
            {
              content: {
                root: { children: [{ type: 'upload', relationTo: 'media', value: id }] },
              },
            },
          ],
        },
      ],
    },
  ],
});

describe('where a file is used', () => {
  it('finds a file in a block inside rich text, and an image in the text', () => {
    expect(usesMedia(schema, schema.pages, withEmbeddedLogo(7), 7)).toBe(true);
    expect(usesMedia(schema, schema.pages, withEmbeddedLogo(7), 8)).toBe(false);
    expect(usesMedia(schema, schema.pages, imageInText(9), 9)).toBe(true);
  });

  it('does not mistake other numbers for the file', () => {
    // A page id, a block's number field and a relationship to a page are not media.
    const doc = { ...homeDoc(), id: 7, template: 'home', sections: [] };
    expect(usesMedia(schema, schema.pages, doc, 7)).toBe(false);
  });

  it('reads authors and site settings through their own fields', () => {
    expect(usesMedia(schema, schema.authors, { name: 'Ann', photo: 4 }, 4)).toBe(true);
    expect(usesMedia(schema, schema.siteSettings, { navigation: { logo: 4 } }, 4)).toBe(true);
  });

  it('says whether the live page, the draft or both use it', () => {
    const docs = new Map<number, DocCopies>([
      // Published with the file, and the draft still has it.
      [1, { stored: { ...withEmbeddedLogo(5), _status: 'published' }, draft: withEmbeddedLogo(5) }],
      // Published with the file; the draft took it out (it is still live until published).
      [
        2,
        { stored: { ...withEmbeddedLogo(5), name: 'B', _status: 'published' }, draft: homeDoc() },
      ],
      // A draft added it.
      [
        3,
        { stored: { ...homeDoc(), name: 'C', _status: 'published' }, draft: withEmbeddedLogo(5) },
      ],
      // Never published: its stored row is not on the site.
      [4, { stored: { ...withEmbeddedLogo(5), name: 'D', _status: 'draft' }, draft: null }],
      // Not used.
      [5, { stored: homeDoc(), draft: homeDoc() }],
    ]);
    const users = usersOf(schema, 'page', docs, 5);
    expect(users.map(({ id, live, draft }) => ({ id, live, draft }))).toEqual([
      { id: 1, live: true, draft: true },
      { id: 2, live: true, draft: false },
      { id: 3, live: false, draft: true },
      { id: 4, live: false, draft: true },
    ]);
    expect(users[0]).toMatchObject({ kind: 'page', name: 'Home' });
  });

  it('names the site settings and sorts live places first', () => {
    const settings = usersOf(
      schema,
      'settings',
      new Map([[1, { stored: { navigation: { logo: 2 }, _status: 'published' }, draft: null }]]),
      2,
    );
    expect(settings).toEqual([
      { kind: 'settings', id: 1, name: 'Site settings', path: null, live: true, draft: false },
    ]);
    const draftPage = {
      kind: 'page',
      id: 9,
      name: 'A',
      path: '/a',
      live: false,
      draft: true,
    } as const;
    expect(sortUsers([draftPage, ...settings]).map((user) => user.kind)).toEqual([
      'settings',
      'page',
    ]);
    expect(usageSummary([draftPage, ...settings])).toBe(
      'Used in 1 live place and 1 draft or saved section.',
    );
    expect(usageSummary([])).toBe('Not used anywhere on this site.');
  });

  it('finds a file in a saved block and in a saved Section group', () => {
    const block = { blockType: 'logoCarousel', logos: [{ image: 3 }] };
    expect(savedUsesMedia(schema, { kind: 'block', data: block }, 3)).toBe(true);
    expect(savedUsesMedia(schema, { kind: 'block', data: block }, 4)).toBe(false);

    const groups = schema.pages.flatMap((field) => field.tabs ?? []).flatMap((tab) => tab.fields);
    const shape = listShape(groups.find((field) => field.name === 'contentSections')!);
    expect(listOfShape(schema, shape)?.name).toBe('contentSections');
    const row = {
      title: 'Logos',
      blocks: [
        {
          blockType: 'tabs',
          items: [
            {
              content: { root: { children: [{ type: 'upload', relationTo: 'media', value: 3 }] } },
            },
          ],
        },
      ],
    };
    expect(savedUsesMedia(schema, { kind: 'row', listShape: shape, data: row }, 3)).toBe(true);
    // A row whose list is gone cannot be read: it is not counted.
    expect(savedUsesMedia(schema, { kind: 'row', listShape: 'gone', data: row }, 3)).toBe(false);
  });

  it('needs the exact file name to delete a file in use', () => {
    expect(confirmsDelete('logo.png', 'logo.png')).toBe(true);
    expect(confirmsDelete('logo.png', ' logo.png ')).toBe(true);
    expect(confirmsDelete('logo.png', 'Logo.png')).toBe(false);
    expect(confirmsDelete('logo.png', '')).toBe(false);
    expect(confirmsDelete('logo.png', null)).toBe(false);
  });
});
