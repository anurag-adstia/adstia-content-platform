import type { ArticleSummary } from '@adstia/sdk';
import type { PageType } from '@adstia/types';
import { describe, expect, it, vi } from 'vitest';

import {
  articleDates,
  heroBreadcrumbs,
  relatedArticlesProps,
  relatedCandidates,
  tocItems,
  contentRuns,
  groupAnchors,
  tocAnchors,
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

  const section = (fields: Record<string, unknown>) => ({
    blockType: 'contentSection',
    includeTableContent: true,
    ...fields,
  });

  it('makes a missing anchor from the h2, unique among every anchor on the page', () => {
    const typed = section({ anchor: 'what-its-for', content: h2('Typed') });
    const made = section({ content: h2("What it's for?") });
    const blank = section({ anchor: '  ', content: h2('Café costs') });
    const unmarked = section({ includeTableContent: false, content: h2('Not listed') });
    const noHeading = section({ content: null });
    const later = section({ content: h2('Café costs') });
    const symbols = section({ content: h2('!!!') });
    const styled = section({ content: h2('Styled') });
    const embedded = section({ content: h2('Embedded') });
    const page = [
      { blockType: 'hero', style: { anchor: '#styled' } },
      {
        blockType: 'articleBody',
        groups: [
          {
            contentSection: [
              { blockType: 'quickFacts', anchor: 'quickfacts' },
              typed,
              made,
              blank,
              unmarked,
              noHeading,
              {
                blockType: 'richTextBlock',
                text: {
                  root: {
                    children: [
                      {
                        type: 'block',
                        fields: { blockType: 'cta', style: { anchor: 'embedded' } },
                      },
                    ],
                  },
                },
              },
            ],
          },
          { contentSection: [later, symbols] },
        ],
      },
      { blockType: 'articleBody', groups: [{ contentSection: [styled, embedded] }] },
    ];
    const anchors = tocAnchors(page);
    expect(anchors.get(typed)).toBe('what-its-for');
    expect(anchors.get(made)).toBe('what-its-for-2');
    expect(anchors.get(blank)).toBe('cafe-costs');
    expect(anchors.get(later)).toBe('cafe-costs-2');
    expect(anchors.get(symbols)).toBe('section');
    expect(anchors.get(styled)).toBe('styled-2');
    expect(anchors.get(embedded)).toBe('embedded-2');
    expect(anchors.has(unmarked)).toBe(false);
    expect(anchors.has(noHeading)).toBe(false);
    expect(tocItems(page[1]!.groups![0] as never, anchors)).toEqual([
      { anchor: 'what-its-for', title: 'Typed' },
      { anchor: 'what-its-for-2', title: "What it's for?" },
      { anchor: 'cafe-costs', title: 'Café costs' },
    ]);
    // the same page gives the same anchors (worked out once per page)
    expect(tocAnchors(page)).toBe(anchors);
  });

  it('gives a repeated anchor "-2", keeps the first, and strips a leading "#"', () => {
    const first = section({ anchor: '#TOC24 ', content: h2('First') });
    const repeat = section({ anchor: 'TOC24', content: h2('Second') });
    const third = section({ anchor: 'TOC24', content: h2('Third') });
    const anchors = tocAnchors([{ contentSection: [first, repeat, third] }]);
    expect([anchors.get(first), anchors.get(repeat), anchors.get(third)]).toEqual([
      'TOC24',
      'TOC24-2',
      'TOC24-3',
    ]);
  });

  it('takes the id from an unlisted section that shares a listed anchor', () => {
    const continuation = section({ anchor: 'TOC14', content: null });
    const heading = section({ anchor: 'TOC14', content: h2('Profiles') });
    const other = section({ anchor: 'TOC9', includeTableContent: false, content: h2('Other') });
    const anchors = tocAnchors([{ contentSection: [continuation, heading, other] }]);
    expect(anchors.get(continuation)).toBe('');
    expect(anchors.get(heading)).toBe('TOC14');
    expect(anchors.has(other)).toBe(false);
  });

  it('leaves years out of a made anchor, so it stays the same each year', () => {
    const year = section({ content: h2('Best plans for March 2026') });
    const may = section({ content: h2('What you may get in 2027 vs 2026') });
    const only = section({ content: h2('2026') });
    const anchors = tocAnchors([{ contentSection: [year, may, only] }]);
    expect(anchors.get(year)).toBe('best-plans-for');
    expect(anchors.get(may)).toBe('what-you-may-get-in-vs');
    expect(anchors.get(only)).toBe('section');
  });

  it('gives a typed anchor another block already has "-2"', () => {
    const listed = section({ anchor: 'quickfacts', content: h2('Facts') });
    const styled = section({ anchor: 'cta', content: h2('Quote') });
    const page = [
      { blockType: 'hero', style: { anchor: 'cta' } },
      {
        blockType: 'articleBody',
        groups: [
          { contentSection: [{ blockType: 'quickFacts', anchor: 'quickfacts' }, listed, styled] },
        ],
      },
    ];
    const anchors = tocAnchors(page);
    expect(anchors.get(listed)).toBe('quickfacts-2');
    expect(anchors.get(styled)).toBe('cta-2');
  });

  it('never gives a section an id the layout uses', () => {
    const block = section({ content: h2('Main content') });
    expect(tocAnchors([{ contentSection: [block] }]).get(block)).toBe('main-content-2');
  });

  it('does not enter populated documents', () => {
    const own = section({ anchor: 'TOC1', content: h2('Mine') });
    const page = [
      {
        blockType: 'carrierCards',
        carrier: {
          id: 7,
          contentSections: [
            { contentSection: [section({ anchor: 'TOC1', content: h2('Theirs') })] },
          ],
        },
      },
      { contentSection: [own] },
    ];
    expect(tocAnchors(page).get(own)).toBe('TOC1');
  });

  it("uses the groups' own anchors when the page does not hold them", () => {
    const block = section({ content: h2('Alone') });
    const groups = [{ contentSection: [block] }] as never;
    expect(groupAnchors(groups, undefined).get(block)).toBe('alone');
    expect(groupAnchors(groups, [{ blockType: 'hero' }]).get(block)).toBe('alone');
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

describe('content sections in the page body', () => {
  const h2 = (title: string) => ({
    root: { children: [{ type: 'heading', tag: 'h2', children: [{ type: 'text', text: title }] }] },
  });
  const section = (fields: Record<string, unknown>) => ({
    blockType: 'contentSection',
    includeTableContent: true,
    ...fields,
  });

  it('gathers content blocks next to each other into runs, in order', () => {
    const hero = { blockType: 'hero' };
    const a = section({ content: h2('A') });
    const cards = { blockType: 'carrierCardWrapper' };
    const hub = { blockType: 'articleHub' };
    const sources = { blockType: 'sources' };
    expect(contentRuns([hero, a, cards, hub, sources] as never)).toEqual([
      { block: hero },
      { run: [a, cards] },
      { block: hub },
      { run: [sources] },
    ]);
    expect(contentRuns(null)).toEqual([]);
  });

  it('lists body sections with the groups’ ones, unique in page order', () => {
    const first = section({ content: h2('Costs') });
    const inGroup = section({ content: h2('Costs') });
    const after = section({ content: h2('Costs') });
    const typed = section({ anchor: 'mine', content: h2('Typed') });
    const clash = section({ anchor: 'styled', content: h2('Clash') });
    const unmarked = section({ includeTableContent: false, anchor: 'mine' });
    const groups = [{ contentSection: [inGroup] }];
    const body = [
      { blockType: 'hero', style: { anchor: 'styled' } },
      first,
      { blockType: 'articleBody', groups },
      after,
      typed,
      unmarked,
      clash,
    ];
    const anchors = tocAnchors(body);
    expect(anchors.get(first)).toBe('costs');
    expect(anchors.get(inGroup)).toBe('costs-2');
    expect(anchors.get(after)).toBe('costs-3');
    expect(anchors.get(typed)).toBe('mine');
    // A continuation block with a listed section's anchor renders with no id.
    expect(anchors.get(unmarked)).toBe('');
    expect(anchors.get(clash)).toBe('styled-2');
    // The Article body's groups get the same anchors as the page's.
    expect(groupAnchors(groups as never, body)).toBe(anchors);
    expect(tocItems({ contentSection: [after, typed] } as never, anchors)).toEqual([
      { anchor: 'costs-3', title: 'Costs' },
      { anchor: 'mine', title: 'Typed' },
    ]);
  });
});
