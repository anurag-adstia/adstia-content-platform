import { describe, expect, it } from 'vitest';

import type { CarrierStats, Review } from '@/lib/db_queries';
import {
  absoluteImageUrl,
  detailedCardSchema,
  reviewsCardSchema,
  shortCardSchema,
} from '@/lib/carriers/schema';

/** Product JSON-LD of the carrier cards (src/lib/carriers/schema.ts). */

const stats = {
  name: 'GEICO',
  logo_url: '//cdn.test/geico.png',
  avg_experience_rating: '4.26',
  total_reviews: 12,
  avg_liability_price: '612.4',
  page_slug: 'geico',
} as CarrierStats;

const review: Review = {
  id: 'r1',
  author_name: 'Sam',
  title: 'Good',
  body: 'Fair claims.',
  score_overall: 4,
  is_verified_purchase: true,
  submitted_at: '2026-11-02',
  state_code: 'TX',
};

describe('absoluteImageUrl (carrier JSON-LD)', () => {
  it('keeps absolute URLs (CMS media URLs are absolute)', () => {
    expect(absoluteImageUrl('https://cdn.example.com/a.svg')).toBe('https://cdn.example.com/a.svg');
  });

  it('gives protocol-relative URLs https', () => {
    expect(absoluteImageUrl('//cdn.example.com/a.svg')).toBe('https://cdn.example.com/a.svg');
  });
});

describe('carrier Product schemas', () => {
  it('names the product after the carrier and vertical', () => {
    const detailed = detailedCardSchema({
      reviews: [review],
      vertical: 'auto',
      stats,
      description: 'GEICO review.',
      pros: ['Cheap'],
      cons: [],
    });
    expect(detailed).toMatchObject({
      '@type': 'Product',
      name: 'GEICO Auto Insurance',
      brand: { '@type': 'Brand', name: 'GEICO' },
      image: 'https://cdn.test/geico.png',
      aggregateRating: { ratingValue: '4.3', ratingCount: 12, reviewCount: 12 },
    });
    // No Offer, and no made-up @id on the rating.
    expect(detailed).not.toHaveProperty('offers');
    expect(detailed?.aggregateRating).not.toHaveProperty('@id');

    expect(shortCardSchema('home', stats)).toMatchObject({ name: 'GEICO Home Insurance' });
    const reviews = reviewsCardSchema([review], 'auto', stats);
    expect(reviews).toMatchObject({ name: 'GEICO Auto Insurance' });
    expect(reviews?.aggregateRating).not.toHaveProperty('@id');
  });

  it('leaves a carrier without reviews out', () => {
    const none = { ...stats, total_reviews: 0 };
    expect(shortCardSchema('auto', none)).toBeNull();
    expect(reviewsCardSchema([], 'auto', stats)).toBeNull();
    expect(
      detailedCardSchema({ reviews: [], vertical: 'auto', stats, pros: [], cons: [] }),
    ).toBeNull();
  });
});
