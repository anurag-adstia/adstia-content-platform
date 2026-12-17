/* eslint-disable @typescript-eslint/no-explicit-any -- walks fixture data */
import type { Page } from '@adstia/types';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BlockBar, blockLabel, insertable, linkTarget } from '@/components/studio/StudioBridge';
import { HomeTemplate } from '@/components/templates/SitePageTemplate';
import { collectBlockPaths } from '@/lib/studio/paths';

// Outside a React server render `cache` does not keep state between calls: use one object.
const request = vi.hoisted(() => ({ paths: null as WeakMap<object, string> | null }));
vi.mock('@/lib/studio/store', () => ({ studioRequest: () => request }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const richText = (children: unknown[]) => ({ root: { type: 'root', children } });
const paragraph = (text: string) => ({
  type: 'paragraph',
  children: [{ type: 'text', text, format: 0 }],
});

/** A homepage with blocks at every depth: section → inner block → tabs → rich text → block. */
const fixture = () =>
  ({
    id: 1,
    name: 'Home',
    template: 'home',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    sections: [
      { id: 's0', blockType: 'homeHeroSection', heading: 'Compare insurance' },
      {
        id: 's1',
        blockType: 'pageSection',
        title: 'Why us',
        innerSection: [
          { id: 'i0', blockType: 'logoCarousel', vertical: 'auto' },
          {
            id: 'i1',
            blockType: 'tabs',
            items: [
              {
                id: 't0',
                label: 'First',
                content: richText([
                  paragraph('Before'),
                  {
                    type: 'block',
                    fields: { id: 'emb', blockType: 'logoCarousel', vertical: 'home' },
                  },
                ]),
              },
            ],
          },
        ],
      },
    ],
  }) as unknown as Page;

const EXPECTED_PATHS = [
  'sections.0',
  'sections.1',
  'sections.1.innerSection.0',
  'sections.1.innerSection.1',
  'sections.1.innerSection.1.items.0.content#emb',
];

const markers = (markup: string) =>
  [
    ...markup.matchAll(
      /data-studio-path="([^"]*)" data-studio-kind="(block|field)" data-studio-name="([^"]+)"/g,
    ),
  ].map(([, path, kind, name]) => ({ path, kind, name }));

beforeEach(() => {
  request.paths = null;
});

describe('collectBlockPaths', () => {
  it('finds every block of the page, with its path', () => {
    const doc = fixture();
    const paths = collectBlockPaths(doc);
    const sections = doc.sections as unknown as Record<string, any>[];
    expect(paths.get(sections[0]!)).toBe('sections.0');
    expect(paths.get(sections[1]!.innerSection[1])).toBe('sections.1.innerSection.1');
    expect(paths.get(sections[1]!.innerSection[1].items[0].content.root.children[1].fields)).toBe(
      'sections.1.innerSection.1.items.0.content#emb',
    );
    // Array rows that are not blocks (tab items) have no path of their own.
    expect(paths.get(sections[1]!.innerSection[1].items[0])).toBeUndefined();
  });

  it('does not enter a reference populated with only a few fields', () => {
    const target = {
      id: 5,
      path: '/geico',
      widgetContent: { prosCons: [{ blockType: 'p', id: 'x' }] },
    };
    const doc = {
      id: 1,
      breadcrumbs: {
        items: [{ id: 'b', link: { reference: { relationTo: 'pages', value: target } } }],
      },
    };
    expect(collectBlockPaths(doc).get(target.widgetContent.prosCons[0]!)).toBeUndefined();
  });

  it('does not enter populated documents in a hasMany relationship', () => {
    const author = { id: 3, updatedAt: '2026-01-01', bio: [{ blockType: 'simpleTable', id: 't' }] };
    const doc = { id: 1, updatedAt: '2026-01-01', reviewer: [author] };
    expect(collectBlockPaths(doc).get(author.bio[0]!)).toBeUndefined();
  });

  it('does not enter other documents (a populated page, an author, media)', () => {
    const referenced = {
      id: 9,
      updatedAt: '2026-01-01',
      widgetContent: { prosCons: [{ blockType: 'prosconsBlok', id: 'x' }] },
    };
    const doc = { id: 1, updatedAt: '2026-01-01', layout: [{ blockType: 'a', ref: referenced }] };
    const paths = collectBlockPaths(doc);
    expect(paths.get(doc.layout[0]!)).toBe('layout.0');
    expect(paths.get(referenced.widgetContent.prosCons[0]!)).toBeUndefined();
  });
});

describe('studio markers', () => {
  it('mark every rendered block, nested and embedded, with its path', () => {
    const doc = fixture();
    request.paths = collectBlockPaths(doc);
    const found = markers(renderToStaticMarkup(<HomeTemplate doc={doc} />));
    const blocks = found.filter((marker) => marker.kind === 'block');
    expect(blocks.filter((marker) => !marker.path)).toEqual([]);
    expect(blocks.map((marker) => marker.path).sort()).toEqual([...EXPECTED_PATHS].sort());
    expect(blocks.find((marker) => marker.path === 'sections.1')?.name).toBe('pageSection');
  });

  it('are not rendered outside a preview: public HTML is unchanged', () => {
    const markup = renderToStaticMarkup(<HomeTemplate doc={fixture()} />);
    expect(markup).not.toContain('data-studio');
  });
});

describe('blockLabel', () => {
  it('turns a block type into a readable name', () => {
    expect(blockLabel('detailedCarrierCardItem')).toBe('Detailed carrier card item');
    expect(blockLabel('faq_block')).toBe('Faq block');
    expect(blockLabel('heroSection')).toBe('Hero section');
  });
});

describe('insert points', () => {
  // Tests run without a DOM: a marker is what the bridge reads of it.
  const marker = (path: string, kind: string) => {
    const attributes: Record<string, string> = {
      'data-studio-path': path,
      'data-studio-kind': kind,
    };
    return { getAttribute: (name: string) => attributes[name] ?? null } as unknown as Element;
  };

  it('are offered for blocks in a blocks field only', () => {
    expect(insertable(marker('layout.0', 'block'))).toBe(true);
    expect(insertable(marker('sections.1.innerSection.12', 'block'))).toBe(true);
    // A block in rich text is moved inside the text; a field area is not a block.
    expect(insertable(marker('sections.1.paragraph#abc', 'block'))).toBe(false);
    expect(insertable(marker('heroSection', 'field'))).toBe(false);
    expect(insertable(marker('contentSections.0', 'field'))).toBe(false);
  });
});

describe('linkTarget', () => {
  const here = { origin: 'https://site.example', pathname: '/car-insurance' };
  const at = (href: string) => linkTarget({ href }, here);

  it('passes the site path of another page, without the preview token', () => {
    expect(at('https://site.example/car-insurance/gap?studio-preview=abc&x=1#cost')).toBe(
      '/car-insurance/gap?x=1#cost',
    );
    expect(at('https://site.example/')).toBe('/');
  });

  it('leaves anchors on this page to the browser', () => {
    expect(at('https://site.example/car-insurance#faq')).toBe('here');
  });

  it('passes other sites whole, and drops what is not http(s)', () => {
    expect(at('https://www.geico.com/auto/')).toBe('https://www.geico.com/auto/');
    expect(at('mailto:help@site.example')).toBeNull();
    expect(at('tel:+18005550100')).toBeNull();
    expect(at('javascript:void(0)')).toBeNull();
  });
});

describe('the bar on the selected block (studio-admin.md §24)', () => {
  it('shows parent, name and the offered buttons; greyed-out ones say why', () => {
    const markup = renderToStaticMarkup(
      <BlockBar
        tools={{
          path: 'layout.0',
          label: 'Carrier Cards',
          parent: 'Page Section',
          actions: { up: 'Already first', down: true, duplicate: true, copy: true },
        }}
        onAction={() => {}}
      />,
    );
    expect(markup).toContain('aria-label="Carrier Cards tools"');
    expect(markup).toContain('aria-label="Select Page Section"');
    expect(markup).toContain('title="Move up: Already first"');
    expect(markup).toMatch(
      /aria-label="Move up"[^>]*aria-disabled="true"|aria-disabled="true"[^>]*aria-label="Move up"/,
    );
    expect(markup).toContain('title="Move down"');
    expect(markup).toContain('aria-label="More"');
  });

  it('leaves out what is not offered', () => {
    const markup = renderToStaticMarkup(
      <BlockBar
        tools={{ path: 'seo', label: 'SEO', parent: null, actions: {} }}
        onAction={() => {}}
      />,
    );
    expect(markup).not.toContain('Select ');
    expect(markup).not.toContain('Move up');
    expect(markup).not.toContain('aria-label="More"');
  });
});
