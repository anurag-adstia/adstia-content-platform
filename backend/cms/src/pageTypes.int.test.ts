import type { Payload, Where } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, testPayload } from '../test/helpers';

/** Page types as data (dynamic-pages.md §7). */

let payload: Payload;
let site: number;
const asSuper = { overrideAccess: true } as const;

const typeOf = async (key: string) =>
  (
    await payload.find({
      collection: 'page-types',
      where: { and: [{ site: { equals: site } }, { key: { equals: key } }] },
      limit: 1,
      ...asSuper,
    })
  ).docs[0]!;

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'page-types-a')).id;
});

describe('page types', () => {
  it('gives a new site the starter types', async () => {
    const { docs } = await payload.find({
      collection: 'page-types',
      where: { site: { equals: site } },
      sort: 'id',
      ...asSuper,
    });
    expect(docs.map((type) => type.key)).toEqual([
      'home',
      'about',
      'blog',
      'archive',
      'insurance',
      'carrier',
      'legal',
    ]);
    expect(await typeOf('carrier')).toMatchObject({
      article: true,
      carrierReview: true,
      defaults: { pageStyle: 'article', schemaType: 'Article', blockContext: 'carrier' },
    });
  });

  it('keeps the type and the old template in step, both ways', async () => {
    const legal = await typeOf('legal');
    const byType = await payload.create({
      collection: 'pages',
      data: { site, name: 'Terms', pageType: legal.id, title: 'Terms' },
      ...asSuper,
    });
    expect(byType.template).toBe('legal');
    const byTemplate = await payload.create({
      collection: 'pages',
      data: { site, name: 'Gap', template: 'insurance' },
      ...asSuper,
    });
    expect(byTemplate.pageType).toMatchObject({ id: (await typeOf('insurance')).id });
  });

  it('reads the type’s features onto the page, for show rules', async () => {
    const carrier = await typeOf('carrier');
    const page = await payload.create({
      collection: 'pages',
      data: { site, name: 'Acme', pageType: carrier.id },
      depth: 0,
      ...asSuper,
    });
    const read = await payload.findByID({ collection: 'pages', id: page.id, depth: 0, ...asSuper });
    expect(read.typeFeatures).toEqual(['article', 'carrierReview']);
  });

  it('finds pages by their type’s switches (carrier cards, listings)', async () => {
    const names = async (where: Where) =>
      (
        await payload.find({
          collection: 'pages',
          where: { and: [{ site: { equals: site } }, where] },
          sort: 'name',
          ...asSuper,
        })
      ).docs.map((page) => page.name);
    expect(await names({ 'pageType.carrierReview': { equals: true } })).toEqual(['Acme']);
    expect(await names({ 'pageType.article': { equals: true } })).toEqual(['Acme', 'Gap']);
  });

  it('puts a page of the homepage type at /', async () => {
    const home = await payload.create({
      collection: 'pages',
      data: { site, name: 'Welcome', pageType: (await typeOf('home')).id, slug: 'welcome' },
      ...asSuper,
    });
    expect(home.path).toBe('/');
  });

  it('a custom type works without code, and has no template', async () => {
    const custom = await payload.create({
      collection: 'page-types',
      data: { site, name: 'Landing page', key: 'landing', allowedBlocks: ['hero', 'pageSection'] },
      ...asSuper,
    });
    const page = await payload.create({
      collection: 'pages',
      data: { site, name: 'Spring offer', pageType: custom.id },
      ...asSuper,
    });
    expect(page.template ?? null).toBeNull();
    expect(page.path).toBe('/spring-offer');
  });

  it('refuses a page without a type', async () => {
    await expect(
      payload.create({ collection: 'pages', data: { site, name: 'Nothing' }, ...asSuper }),
    ).rejects.toThrow(/page type/i);
  });

  it('lets only super-admins change types, and anyone read them', async () => {
    const legal = await typeOf('legal');
    await expect(
      payload.update({
        collection: 'page-types',
        id: legal.id,
        data: { name: 'Policies' },
        overrideAccess: false,
      }),
    ).rejects.toThrow();
    const read = await payload.findByID({
      collection: 'page-types',
      id: legal.id,
      overrideAccess: false,
    });
    expect(read.name).toBe('Legal');
  });
});
