import type { ArticleSummary } from '@adstia/sdk';
import type { PageType } from '@adstia/types';
import { describe, expect, it, vi } from 'vitest';

import {
  articleDates,
  heroBreadcrumbs,
  relatedArticlesProps,
  relatedCandidates,
  tocItems,
  withTocAnchors,
  type ArticleDoc,
} from '@/components/templates/article';

vi.mock('@/cms', () => ({
  articleKey: (doc: { id: number; legacyId?: string | null }) => doc.legacyId || `page-${doc.id}`,
}));

const INSURANCE = { id: 1, key: 'insurance', name: 'Insurance guide', article: true } as PageType;
const CARRIER = { id: 2, key: 'carrier', name: 'Carrier review', article: true } as PageType;

const page = (data: Partial<ArticleDoc>): ArticleDoc =>
  ({
    id: 7,
    name: 'Gap insurance',
    pageType: INSURANCE,
    path: '/car-insurance/gap',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2026-02-02T00:00:00.000Z',
    ...data,
  }) as ArticleDoc;

describe('articleDates', () => {
  it('uses the editorial date, falling back to the last save', () => {
    expect(
      articleDates(page({ lastEditorialUpdate: '2025-06-01T00:00:00.000Z' })).lastEditorialUpdate,
    ).toBe('2025-06-01T00:00:00.000Z');
    expect(articleDates(page({})).lastEditorialUpdate).toBe('2026-02-02T00:00:00.000Z');
  });

  it('uses the first publish date, falling back to creation', () => {
    expect(articleDates(page({})).first_published_at).toBe('2025-01-01T00:00:00.000Z');
    expect(articleDates(page({ firstPublishedAt: '2025-03-03' })).first_published_at).toBe(
      '2025-03-03',
    );
  });
});

describe('heroBreadcrumbs', () => {
  const items = [
    {
      id: 'a',
      label: 'Car Insurance',
      link: {
        type: 'reference' as const,
        reference: {
          relationTo: 'pages' as const,
          value: { path: '/car-insurance' } as never,
        },
      },
    },
    { id: 'b', label: 'Gap' },
  ];

  it('maps items to links when the hero shows breadcrumbs', () => {
    expect(
      heroBreadcrumbs(page({ heroSection: { heroBreadcrumb: true }, breadcrumbs: { items } })),
    ).toEqual([
      { key: 'a', label: 'Car Insurance', href: '/car-insurance' },
      { key: 'b', label: 'Gap', href: '#' },
    ]);
  });

  it('is null when hidden by the hero or placed in the footer', () => {
    expect(
      heroBreadcrumbs(page({ heroSection: { heroBreadcrumb: false }, breadcrumbs: { items } })),
    ).toBeNull();
    expect(
      heroBreadcrumbs(
        page({ heroSection: { heroBreadcrumb: true }, breadcrumbs: { position: 'footer', items } }),
      ),
    ).toBeNull();
  });

  it('is an empty trail (not null) when shown without items', () => {
    expect(heroBreadcrumbs(page({ heroSection: { heroBreadcrumb: true } }))).toEqual([]);
  });
});

describe('tocItems', () => {
  const h2 = (title: string) => ({
    root: { children: [{ type: 'heading', tag: 'h2', children: [{ type: 'text', text: title }] }] },
  });

  it('lists marked content sections with an anchor and an h2', () => {
    const group = {
      contentSection: [
        {
          blockType: 'contentSection',
          anchor: 'what',
          includeTableContent: true,
          content: h2('What it is'),
        },
        {
          blockType: 'contentSection',
          anchor: 'skip',
          includeTableContent: false,
          content: h2('Hidden'),
        },
        { blockType: 'contentSection', includeTableContent: true, content: h2('No anchor') },
        { blockType: 'contentSection', anchor: 'noh2', includeTableContent: true, content: null },
        { blockType: 'sources', title: 'Sources' },
      ],
    } as never;
    expect(tocItems(group)).toEqual([{ anchor: 'what', title: 'What it is' }]);
  });

  it('gives marked sections with an h2 but no anchor one made from the heading', () => {
    const groups = [
      {
        contentSection: [
          { blockType: 'quickFacts', anchor: 'quickfacts' },
          {
            blockType: 'contentSection',
            anchor: 'what-its-for',
            includeTableContent: true,
            content: h2('Typed'),
          },
          { blockType: 'contentSection', includeTableContent: true, content: h2("What it's for?") },
          {
            blockType: 'contentSection',
            anchor: '  ',
            includeTableContent: true,
            content: h2('Café costs'),
          },
          { blockType: 'contentSection', includeTableContent: false, content: h2('Not listed') },
          { blockType: 'contentSection', includeTableContent: true, content: null },
        ],
      },
      {
        contentSection: [
          { blockType: 'contentSection', includeTableContent: true, content: h2('Café costs') },
        ],
      },
      {
        contentSection: [
          { blockType: 'contentSection', includeTableContent: true, content: h2('!!!') },
        ],
      },
    ] as never;
    const [first, second, third] = withTocAnchors(groups);
    expect(tocItems(first!)).toEqual([
      { anchor: 'what-its-for', title: 'Typed' },
      { anchor: 'what-its-for-2', title: "What it's for?" },
      { anchor: 'cafe-costs', title: 'Café costs' },
    ]);
    expect(tocItems(second!)).toEqual([{ anchor: 'cafe-costs-2', title: 'Café costs' }]);
    expect(tocItems(third!)).toEqual([{ anchor: 'section', title: '!!!' }]);
    // unmarked sections and sections without an h2 keep no anchor
    expect((first!.contentSection![4] as { anchor?: string }).anchor).toBeUndefined();
    expect((first!.contentSection![5] as { anchor?: string }).anchor).toBeUndefined();
  });

  it('leaves groups that need no anchor untouched', () => {
    const group = {
      contentSection: [{ blockType: 'contentSection', anchor: 'a', includeTableContent: true }],
    };
    expect(withTocAnchors([group] as never)[0]).toBe(group);
    expect(withTocAnchors(null)).toEqual([]);
  });
});

const summary = (data: Partial<ArticleSummary>): ArticleSummary =>
  ({ id: 1, name: 'Article', pageType: INSURANCE, path: '/p', ...data }) as ArticleSummary;

describe('relatedCandidates', () => {
  it('keys articles by legacy id when migrated, so manual picks match', () => {
    const picked = { id: 9, legacyId: 'sb-9', name: 'Picked' };
    const props = relatedCandidates(
      page({
        legacyId: 'sb-7',
        relatedMode: 'manual',
        manualRelatedArticles: [picked as never, 3],
      }),
      [
        summary({
          id: 9,
          legacyId: 'sb-9',
          name: 'Picked',
          productType: 'car',
          seoImage: { id: 1, url: '/m.png' } as never,
        }),
      ],
    );
    expect(props.current.uuid).toBe('sb-7');
    expect(props.current.manualRelatedArticles).toEqual(['sb-9']);
    expect(props.allArticles[0]).toMatchObject({
      uuid: 'sb-9',
      path: '/p',
      featuredImage: { filename: '/m.png' },
      component: 'insurance',
    });
  });

  it('matches carrier pages against carrier pages only', () => {
    const props = relatedCandidates(page({ id: 4, pageType: CARRIER }), [
      summary({
        id: 5,
        pageType: CARRIER,
        name: 'Allstate',
        path: '/car-insurance/companies/allstate',
      }),
      summary({ id: 6, pageType: INSURANCE }),
    ]);
    expect(props.current).toMatchObject({ uuid: 'page-4', component: 'carrier' });
    expect(props.allArticles).toEqual([
      expect.objectContaining({ uuid: 'page-5', component: 'carrier' }),
    ]);
  });
});

describe('relatedArticlesProps', () => {
  const many = Array.from({ length: 10 }, (_, index) =>
    summary({ id: 10 + index, name: `A${index}`, path: `/a${index}`, productType: 'car' }),
  );

  it('sends only the chosen articles, at most six, not every candidate', () => {
    const props = relatedArticlesProps(page({ id: 1, productType: 'car' }), many);
    expect(props.related).toHaveLength(6);
    expect(props.layout).toBe('list');
    expect(props).not.toHaveProperty('allArticles');
  });

  it('puts manual picks first in manual mode, and ignores them in auto mode', () => {
    const picked = { id: 19, name: 'A9' };
    const manual = relatedArticlesProps(
      page({ id: 1, relatedMode: 'manual', manualRelatedArticles: [picked as never] }),
      many,
    );
    expect(manual.related[0]).toMatchObject({ uuid: 'page-19' });
    const auto = relatedArticlesProps(
      page({
        id: 1,
        productType: 'car',
        relatedMode: 'auto',
        manualRelatedArticles: [picked as never],
      }),
      [summary({ id: 19, name: 'A9', productType: 'home' }), ...many.slice(0, 6)],
    );
    expect(auto.related.map((article) => article.uuid)).not.toContain('page-19');
  });

  it('never offers the page itself, and keeps carriers with carriers', () => {
    const props = relatedArticlesProps(page({ id: 4, pageType: CARRIER }), [
      summary({ id: 4, pageType: CARRIER }),
      summary({ id: 5, pageType: CARRIER }),
      summary({ id: 6, pageType: INSURANCE }),
    ]);
    expect(props.related.map((article) => article.uuid)).toEqual(['page-5']);
  });
});
