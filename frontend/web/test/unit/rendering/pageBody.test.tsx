import type { ArticleSummary } from '@adstia/sdk';
import type { Page } from '@adstia/types';
import type { ReactNode } from 'react';
import { prerender } from 'react-dom/static';
import { describe, expect, it, vi } from 'vitest';

import { ArticleTemplate } from '@/components/templates/ArticleTemplate';
import { LegalTemplate } from '@/components/templates/LegalTemplate';
import { bodySettings, PageBody } from '@/components/templates/PageBody';
import {
  AboutTemplate,
  ArchiveTemplate,
  HomeTemplate,
  KnowledgeTemplate,
} from '@/components/templates/SitePageTemplate';
import { fallbackDescription } from '@/lib/content/metadata';
import { buildPageSchemas } from '@/lib/content/pageSchemas';
import type { ListingSource } from '@/lib/content/listings';

/**
 * A page built from its body (dynamic-pages.md Phase 2) gives the same HTML as its template,
 * for every page style: the bar for moving pages onto bodies (Phase 3).
 */

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const summaries = [1, 2, 3].map(
  (n) =>
    ({
      id: 10 + n,
      name: `Article ${n}`,
      template: 'insurance',
      path: `/car-insurance/a${n}`,
      productType: 'car',
    }) as ArticleSummary,
);
const sources: ListingSource[] = [1, 2, 3, 4].map((n) => ({
  key: `s${n}`,
  path: `/car-insurance/s${n}`,
  title: `Source ${n}`,
  collection: n % 2 ? 'insurance' : 'carrier',
  tags: n % 2 ? ['reviews'] : ['guides'],
  authorIds: [],
  lastUpdated: `2026-01-0${n}T00:00:00.000Z`,
}));

vi.mock('@/cms', () => ({
  articleKey: (doc: { id: number; legacyId?: string | null }) => doc.legacyId || `page-${doc.id}`,
  getArticleSummaries: async () => summaries,
  getListingSources: async () => sources,
}));

type Body = NonNullable<Page['body']>;

const page = (data: Partial<Page>): Page =>
  ({
    id: 7,
    name: 'Page',
    path: '/car-insurance/gap',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2026-02-02T00:00:00.000Z',
    ...data,
  }) as Page;

const text = (value: string) =>
  ({
    root: {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', text: value, format: 0 }] }],
    },
  }) as unknown as NonNullable<Page['content']>;

const html = async (node: ReactNode) => {
  const { prelude } = await prerender(<>{node}</>);
  return (await new Response(prelude).text()).replace(/<link rel="preload"[^>]*\/>/g, '');
};

const hero = {
  heroType: 'hero-1',
  heading: 'Gap insurance',
  subheading: 'What it covers',
  heroBreadcrumb: true,
} as const;
const breadcrumbs = {
  items: [{ id: 'b1', label: 'Car insurance', link: { type: 'custom', url: '/car-insurance' } }],
} as Page['breadcrumbs'];
const params = { page: 1 };

/** The same page twice: as its template shows it, and built from `body` with `settings`. */
const both = async (
  template: (doc: Page) => ReactNode,
  doc: Page,
  body: Body,
  settings: Pick<Page, 'pageStyle' | 'schemaType' | 'blockContext'>,
) => {
  const fromTemplate = await html(template(doc));
  const fromBody = await html(<PageBody doc={{ ...doc, body, ...settings }} params={params} />);
  return { fromTemplate, fromBody };
};

describe('a page built from its body gives its template’s HTML', () => {
  it('home', async () => {
    const sections = [
      { id: 'h', blockType: 'homeHeroSection', heading: 'Compare insurance' },
      { id: 'p', blockType: 'pageSection', title: 'Why us' },
    ] as NonNullable<Page['sections']>;
    const { fromTemplate, fromBody } = await both(
      (doc) => <HomeTemplate doc={doc} />,
      page({ template: 'home', sections }),
      sections as Body,
      { pageStyle: 'home', blockContext: 'none' },
    );
    expect(fromBody).toBe(fromTemplate);
    expect(fromBody).toContain('Why us');
  });

  it('about', async () => {
    const columns = [
      {
        id: 'c1',
        type: 'row',
        layout: '1',
        bgColor: 'light',
        sectionWrapper: [{ id: 'i1', headline: 'Who we are', paragraph: text('We help.') }],
      },
    ] as NonNullable<Page['aboutSections']>;
    const { fromTemplate, fromBody } = await both(
      (doc) => <AboutTemplate doc={doc} />,
      page({ template: 'about', heroSection: hero, breadcrumbs, aboutSections: columns }),
      [
        { id: 'h', blockType: 'hero', ...hero },
        ...columns.map((group) => ({ ...group, blockType: 'columnSection' as const })),
      ] as Body,
      { pageStyle: 'about', schemaType: 'AboutPage', blockContext: 'none' },
    );
    expect(fromBody).toBe(fromTemplate);
    expect(fromBody).toContain('Who we are');
  });

  it('insurance and carrier articles', async () => {
    const groups = [
      {
        id: 'g1',
        bgColor: 'light',
        contentSection: [
          {
            id: 'cs1',
            blockType: 'contentSection',
            anchor: 'what',
            includeTableContent: true,
            content: text('What gap covers'),
          },
        ],
      },
    ] as NonNullable<Page['contentSections']>;
    const intro = [{ id: 'p1', blockType: 'pageSection', title: 'At a glance' }] as NonNullable<
      Page['pageSection']
    >;
    const related = { relatedMode: 'auto', relatedCardLayout: 'list' } as const;
    for (const [template, settings] of [
      ['insurance', { pageStyle: 'article', blockContext: 'product' }],
      ['carrier', { pageStyle: 'article', schemaType: 'Article', blockContext: 'carrier' }],
    ] as const) {
      const { fromTemplate, fromBody } = await both(
        (doc) => <ArticleTemplate doc={doc} />,
        page({
          template,
          productType: 'car',
          stateList: 'TX',
          heroSection: hero,
          breadcrumbs,
          pageSection: intro,
          contentSections: groups,
          showLastUpdatedBelowHero: true,
          ...related,
        }),
        [
          { id: 'h', blockType: 'hero', ...hero },
          ...intro,
          {
            id: 'a',
            blockType: 'articleBody',
            groups,
            showLastUpdatedBelowHero: true,
            ...related,
          },
        ] as Body,
        settings,
      );
      expect(fromBody).toBe(fromTemplate);
      expect(fromBody).toContain('What gap covers');
      expect(fromBody).toContain('At a glance');
    }
  });

  it('knowledge hub and archive', async () => {
    const lists = [{ id: 'l1', title: 'Reviews', tag: 'reviews', layout: 'grid' }] as NonNullable<
      Page['articleListing']
    >;
    const hub = await both(
      (doc) => KnowledgeTemplate({ doc, params }),
      page({ template: 'blog', path: '/knowledge', heroSection: hero, articleListing: lists }),
      [
        { id: 'h', blockType: 'hero', ...hero },
        { id: 'l', blockType: 'articleHub', lists },
      ] as Body,
      { pageStyle: 'hub', blockContext: 'none' },
    );
    expect(hub.fromBody).toBe(hub.fromTemplate);

    const archive = await both(
      (doc) => ArchiveTemplate({ doc, params }),
      page({ template: 'archive', path: '/archive', heroSection: hero }),
      [
        { id: 'h', blockType: 'hero', ...hero },
        { id: 'a', blockType: 'articleArchive', onlyTemplate: 'insurance', perPage: 10 },
      ] as Body,
      { pageStyle: 'archive', blockContext: 'none' },
    );
    expect(archive.fromBody).toBe(archive.fromTemplate);
    expect(archive.fromBody).toContain('Source 3');
  });

  it('legal, with its structured data and description read from the body', async () => {
    const legal = {
      title: 'Privacy policy',
      subtitle: 'How we use data',
      effectiveDate: '2025-05-01T00:00:00.000Z',
      lastUpdated: '2025-06-01T00:00:00.000Z',
      content: text('We collect little.'),
    };
    const doc = page({ template: 'legal', path: '/privacy', ...legal });
    const settings = {
      pageStyle: 'legal',
      schemaType: 'WebPage',
      blockContext: 'none',
    } as const;
    const body = [{ id: 'l', blockType: 'legalText', ...legal }] as Body;
    const { fromTemplate, fromBody } = await both(
      (d) => <LegalTemplate doc={d} />,
      doc,
      body,
      settings,
    );
    expect(fromBody).toBe(fromTemplate);

    // Only the body holds the legal text: structured data reads it from there.
    const bodyOnly = page({ template: 'legal', path: '/privacy', body, ...settings });
    const site = { name: 'Site', origin: 'https://example.com' };
    expect(buildPageSchemas({ collection: 'pages', doc: bodyOnly }, site)).toEqual(
      buildPageSchemas({ collection: 'pages', doc }, site),
    );
  });

  it('empty settings follow the page’s template', async () => {
    const legal = { title: 'Terms', content: text('Be nice.') };
    const doc = page({ template: 'legal', ...legal });
    const unset = await html(
      <PageBody
        doc={{ ...doc, body: [{ id: 'l', blockType: 'legalText', ...legal }] as Body }}
        params={params}
      />,
    );
    expect(unset).toBe(await html(<LegalTemplate doc={doc} />));
    expect(bodySettings(page({ template: 'carrier' }))).toEqual({
      pageStyle: 'article',
      schemaType: 'Article',
      blockContext: 'carrier',
    });
    expect(bodySettings(page({ template: 'about', pageStyle: 'article' })).pageStyle).toBe(
      'article',
    );
  });

  it('reads the fallback description from the body’s hero', () => {
    expect(
      fallbackDescription(
        page({ body: [{ id: 'h', blockType: 'hero', subheading: 'From the body' }] as Body }),
      ),
    ).toBe('From the body');
    expect(fallbackDescription(page({ heroSection: { subheading: 'From the group' } }))).toBe(
      'From the group',
    );
  });
});
