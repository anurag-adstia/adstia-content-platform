import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CarrierCardSmallBlock,
  DetailedCarrierCardBlock,
  ReviewsCarrierCardBlock,
} from '@/components/blocks/carriers';
import { nestedContext, type BlockData } from '@/components/blocks/types';
import { compareHref, linesOf, prosConsOf } from '@/lib/carriers/cards';
import { carrierPageProduct } from '@/lib/carriers/pageProduct';
import type { Page } from '@adstia/types';

/** Carrier blocks: helpers, and the native blocks against a fake carrier API. */

const GEICO = '/car-insurance/companies/geico';

const stats = {
  name: 'Geico',
  logo_url: 'https://cdn.example/geico.png',
  avg_experience_rating: '4.2',
  avg_coverage_options: '4',
  avg_customer_service: '4',
  avg_discount_availability: '4',
  total_reviews: 62,
  avg_liability_price: '101.6',
  avg_full_coverage_price: '180',
  page_slug: GEICO,
};
const quoteCard = {
  carrier_name: 'Geico',
  logo_url: 'https://cdn.example/geico-card.png',
  liability_price: '88.4',
  quoted_date: '2026-02-14T00:00:00.000Z',
  mini_description: 'Recent liability quote in Dallas.',
  page_slug: GEICO,
};
const review = {
  id: 'r1',
  author_name: 'Ann',
  title: 'Great',
  body: 'Good service',
  score_overall: 5,
  is_verified_purchase: true,
  submitted_at: '2026-02-15T18:47:00.000Z',
  state_code: 'TX',
};

/** Requested URLs, and a fake carrier API answering them. */
let requested: URL[] = [];
beforeEach(() => {
  requested = [];
  vi.stubEnv('NEXT_PUBLIC_CARRIERS_API_URL', 'http://carriers.test');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string) => {
      const url = new URL(input);
      requested.push(url);
      const body: Record<string, unknown> = {
        '/api/carriers/stats': { stats },
        '/api/carriers/cards-small': { cards: [quoteCard] },
        '/api/reviews': { reviews: [review], total: 62 },
      }[url.pathname] ?? { error: 'not found' };
      return new Response(JSON.stringify(body), { status: body.error ? 404 : 200 });
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const html = async (node: Promise<ReactNode> | ReactNode) =>
  renderToStaticMarkup(<>{await node}</>).replace(/<link rel="preload"[^>]*\/>/g, '');

const query = (path: string) =>
  Object.fromEntries(requested.find((url) => url.pathname === path)?.searchParams ?? []);

describe('carrier card helpers', () => {
  it("nested blocks keep the page's state but not its product type", () => {
    expect(nestedContext({ productType: 'car', isCarrierPage: true, stateList: 'TX' })).toEqual({
      stateList: 'TX',
    });
    expect(nestedContext({ productType: 'car' })).toEqual({});
  });

  it("compare buttons go to the quiz on a carrier's page, else to the carrier's page", () => {
    expect(compareHref({ isCarrierPage: true, productType: 'Car' }, GEICO)).toBe(
      '/quiz/car-insurance-quiz',
    );
    expect(compareHref({ isCarrierPage: true, productType: 'boat' }, undefined, GEICO)).toBe(GEICO);
    expect(compareHref({ productType: 'car' }, '', GEICO)).toBe(GEICO);
    expect(compareHref({}, undefined)).toBe('/');
  });

  it('splits list items into trimmed lines', () => {
    expect(linesOf([{ item: ' Safe drivers \nBundling\n\n' }, { item: 'Students' }])).toEqual([
      'Safe drivers',
      'Bundling',
      'Students',
    ]);
    expect(linesOf(null)).toEqual([]);
  });

  it('reads pros and cons blocks', () => {
    expect(prosConsOf({ prosTitle: 'Pros', pros: [{ item: 'Cheap' }], cons: null })).toEqual({
      prosTitle: 'Pros',
      consTitle: undefined,
      pros: ['Cheap'],
      cons: [],
    });
    expect(prosConsOf(undefined)).toBeNull();
  });
});

describe('carrier card blocks', () => {
  it("small card: fetches on the server with the page's state, so the browser does not", async () => {
    const block = {
      blockType: 'carrierCardSmall',
      carrierName: { carrier: GEICO, vertical: 'auto' },
      ButtonText: 'Find Similar',
    } as BlockData<'carrierCardSmall'>;

    const markup = await html(
      CarrierCardSmallBlock({ block, context: { stateList: 'TX', isCarrierPage: true } }),
    );

    expect(query('/api/carriers/cards-small')).toEqual({ page_slug: GEICO, state_code: 'TX' });
    // The quote card's logo, price, date and description (K1: the server sends the full card).
    // Through the proxy, then resized by the image optimizer (src/utils/responsiveImage.ts).
    expect(markup).toContain(
      `/_next/image?url=${encodeURIComponent(`/api/proxy-image?url=${encodeURIComponent(quoteCard.logo_url)}`)}`,
    );
    expect(markup).toContain('>$88<');
    expect(markup).toContain('Feb 14, 2026');
    expect(markup).toContain('<p>Recent liability quote in Dallas.</p>');
    // On a carrier page the button goes to the quiz (no product type: "auto", as before).
    expect(markup).toContain('href="/quiz/car-insurance-quiz"');
    expect(markup).toContain('Find Similar');
  });

  it('detailed card: advice comes from the referenced carrier page; no JSON-LD', async () => {
    const block = {
      blockType: 'DetailedCarrierCardItem',
      id: 'card-1',
      carrier_config: { carrier: GEICO, vertical: 'auto' },
      bestForTags: [{ item: 'Safe drivers\nStudents' }],
      carrierReference: [
        {
          id: 1,
          metaDescription: 'Geico review',
          widgetContent: {
            howDriverFeelContent: 'Drivers like it.',
            prosCons: [
              {
                blockType: 'prosconsBlok',
                prosTitle: 'Pros',
                consTitle: 'Cons',
                pros: [{ item: 'Cheap' }],
                cons: [{ item: 'Few agents' }],
              },
            ],
          },
        },
      ],
    } as unknown as BlockData<'DetailedCarrierCardItem'>;

    const markup = await html(
      DetailedCarrierCardBlock({ block, context: { productType: 'car', stateList: 'TX' } }),
    );

    expect(query('/api/reviews')).toEqual({ page_url: GEICO, vertical: 'auto', state_code: 'TX' });
    expect(markup).toContain('Drivers like it.');
    expect(markup).toContain('>Safe drivers</span>');
    expect(markup).toContain('id="reviews-card-1"');
    expect(markup).toContain(`href="${GEICO}"`); // not a carrier page: the carrier's page

    // A guide listing carriers marks up none of them: the carrier's own page has its Product.
    expect(markup).not.toContain('application/ld+json');
  });

  it('cards without a carrier render nothing and fetch nothing', async () => {
    const block = { blockType: 'reviewsCarrierCardItem' } as BlockData<'reviewsCarrierCardItem'>;
    expect(await html(ReviewsCarrierCardBlock({ block, context: {} }))).toBe('');
    expect(requested).toEqual([]);
  });

  it("a failing carrier API leaves the card's empty state, not an error", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 500 })),
    );
    const block = {
      blockType: 'reviewsCarrierCardItem',
      id: 'r',
      carrier_config: { carrier: GEICO },
    } as BlockData<'reviewsCarrierCardItem'>;

    const markup = await html(ReviewsCarrierCardBlock({ block, context: {} }));
    expect(markup).toContain('Reviews (0)');
    expect(markup).not.toContain('application/ld+json');
  });
});

describe('the carrier review page’s Product', () => {
  const widgetContent = {
    prosCons: [{ blockType: 'prosconsBlok', pros: [{ item: 'Cheap' }], cons: [{ item: 'Few' }] }],
  };
  const carrierType = { id: 5, key: 'carrier', name: 'Carrier review', carrierReview: true };
  const geicoPage = (data: Record<string, unknown> = {}) =>
    ({
      id: 7,
      name: 'Geico',
      path: GEICO,
      pageType: carrierType,
      productType: 'car',
      metaDescription: 'Geico review',
      widgetContent,
      body: [
        {
          blockType: 'articleBody',
          groups: [
            {
              contentSection: [
                {
                  blockType: 'shortCarrierCardItem',
                  carrier_config: { carrier: GEICO, vertical: 'auto' },
                  carrierLogo: { id: 3, url: 'https://cms.test/geico.svg' },
                },
              ],
            },
          ],
        },
      ],
      ...data,
    }) as unknown as Page;

  it('is one Product of the page’s own carrier, with its reviews, pros and cons', async () => {
    const product = await carrierPageProduct(geicoPage());
    expect(query('/api/carriers/stats')).toEqual({ page_slug: GEICO });
    // The whole carrier's reviews, of its card's vertical, not one state's.
    expect(query('/api/reviews')).toEqual({ page_url: GEICO, vertical: 'auto' });
    expect(product).toMatchObject({
      '@type': 'Product',
      name: 'Geico Auto Insurance',
      description: 'Geico review',
      brand: { '@type': 'Brand', name: 'Geico' },
      image: 'https://cms.test/geico.svg',
      aggregateRating: { ratingValue: '4.2', reviewCount: 62 },
    });
    expect(product).not.toHaveProperty('offers');
    expect((product?.review as Record<string, unknown>[]).map((r) => Object.keys(r)[1])).toEqual([
      'reviewRating',
      'negativeNotes',
      'positiveNotes',
    ]);
  });

  it('is only on a carrier review page', async () => {
    expect(
      await carrierPageProduct(geicoPage({ pageType: { ...carrierType, carrierReview: false } })),
    ).toBeNull();
    expect(await carrierPageProduct(geicoPage({ pageType: 3, template: 'insurance' }))).toBeNull();
    expect(requested).toEqual([]);
    // Saved before page types: its template says so.
    expect(
      await carrierPageProduct(geicoPage({ pageType: 3, template: 'carrier' })),
    ).not.toBeNull();
  });

  it('asks the API in its words without a card, and keeps the rating without reviews', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => {
        const url = new URL(input);
        requested.push(url);
        const body = url.pathname === '/api/reviews' ? { reviews: [], total: 0 } : { stats };
        return new Response(JSON.stringify(body));
      }),
    );
    const product = await carrierPageProduct(geicoPage({ body: [] }));
    expect(query('/api/reviews')).toEqual({ page_url: GEICO, vertical: 'auto' });
    expect(product).toMatchObject({
      name: 'Geico Auto Insurance',
      aggregateRating: { reviewCount: 62 },
    });
    expect(product).not.toHaveProperty('review');
  });
});
