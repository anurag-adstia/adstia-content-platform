import { describe, expect, it } from 'vitest';

import type { PageMatch } from '@adstia/sdk';

import { buildPageSchemas } from '@/lib/content/pageSchemas';

/** JSON-LD the layout adds for CMS pages (src/lib/content/pageSchemas.ts). */

const site = { name: 'Affordable Plans', origin: 'https://affordableplans.net' };

const bio = (text: string) => ({
  root: { children: [{ type: 'paragraph', children: [{ type: 'text', text }] }] },
});

const author = {
  id: 3,
  name: 'John Marshall',
  path: '/authors/john-marshall',
  profileImage: { id: 9, url: '/api/media/file/john.webp', alt: '' },
  shortBio: {
    root: {
      children: [
        { type: 'paragraph', children: [{ type: 'text', text: 'Writer.' }] },
        { type: 'paragraph', children: [{ type: 'text', text: 'Chicago.' }] },
      ],
    },
  },
};

const match = (collection: string, doc: Record<string, unknown>) =>
  ({ collection, doc: { id: 1, name: 'Page', ...doc } }) as unknown as PageMatch;

/** A page of the given template. */
const page = (template: string, doc: Record<string, unknown> = {}) =>
  match('pages', { template, ...doc });

const schemasOf = (value: PageMatch) => buildPageSchemas(value, site);

const types = (schemas: Record<string, unknown>[]) => schemas.map((s) => s['@type']);

describe('buildPageSchemas', () => {
  it('gives insurance articles an Article and breadcrumbs', () => {
    const schemas = schemasOf(
      page('insurance', {
        name: 'Gap',
        metaTitle: 'Gap Insurance Cost',
        metaDescription: 'What it costs.',
        path: '/car-insurance/types/gap',
        firstPublishedAt: '2026-08-04T19:49:26.638Z',
        updatedAt: '2026-08-05T10:00:00.000Z',
        author: [author, 7],
        editor: [],
        reviewer: [author],
        breadcrumbs: {
          items: [
            {
              label: 'Homeowners',
              link: {
                type: 'reference',
                reference: { relationTo: 'pages', value: { path: '/car-insurance' } },
              },
            },
            { label: 'Gap', link: { type: 'custom', url: '/car-insurance/types/gap' } },
            // No link: the page itself.
            { label: 'Gap insurance' },
          ],
        },
      }),
    );
    expect(types(schemas)).toEqual(['Article', 'BreadcrumbList']);
    expect(schemas[0]).toMatchObject({
      headline: 'Gap Insurance Cost',
      datePublished: '2026-08-04T19:49:26.638Z',
      dateModified: '2026-08-05T10:00:00.000Z',
      author: [
        {
          '@type': 'Person',
          name: 'John Marshall',
          url: 'https://affordableplans.net/authors/john-marshall',
          jobTitle: 'Expert Writer',
          // Paragraphs joined without a separator, as Storyblok's text extraction did.
          description: 'Writer.Chicago.',
        },
      ],
      editor: [],
      mainEntityOfPage: {
        '@id': 'https://affordableplans.net/car-insurance/types/gap',
        reviewedBy: [{ name: 'John Marshall', jobTitle: 'Reviewer' }],
      },
    });
    // No SEO or Hero image: no image field (not an empty list).
    expect(schemas[0]).not.toHaveProperty('image');
    expect(schemas[1]).toMatchObject({
      itemListElement: [
        // "Home" first, as the page's breadcrumbs show it.
        { position: 1, name: 'Home', item: 'https://affordableplans.net/' },
        // The known label mix-up is corrected, as before.
        { position: 2, name: 'Car Insurance', item: 'https://affordableplans.net/car-insurance' },
        { position: 3, name: 'Gap', item: 'https://affordableplans.net/car-insurance/types/gap' },
        {
          position: 4,
          name: 'Gap insurance',
          item: 'https://affordableplans.net/car-insurance/types/gap',
        },
      ],
    });
  });

  it('gives articles their SEO image, else their Hero image', () => {
    const media = (url: string) => ({ id: 1, url, alt: '' });
    const imageOf = (doc: Record<string, unknown>) =>
      schemasOf(page('insurance', { path: '/x', ...doc }))[0]?.image;
    const hero = { blockType: 'hero', image: media('https://cdn.test/hero.webp') };
    expect(imageOf({ seoImage: media('https://cdn.test/seo.webp'), body: [hero] })).toEqual([
      'https://cdn.test/seo.webp',
    ]);
    // Built from sections: the first Hero block's image.
    expect(imageOf({ body: [{ blockType: 'faq' }, hero] })).toEqual(['https://cdn.test/hero.webp']);
    // Built from its template: the hero group's image.
    expect(imageOf({ heroSection: { image: media('//cdn.test/group.webp') } })).toEqual([
      'https://cdn.test/group.webp',
    ]);
  });

  it('names the site on the home page only', () => {
    expect(schemasOf(page('home', { path: '/' }))).toEqual([
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': 'https://affordableplans.net/#website',
        name: 'Affordable Plans',
        url: 'https://affordableplans.net/',
        publisher: { '@id': 'https://affordableplans.net/#organization' },
      },
    ]);
    expect(types(schemasOf(page('about', { path: '/about' })))).toEqual(['AboutPage']);
  });

  it('makes relative breadcrumb links absolute on the site origin', () => {
    const schemas = buildPageSchemas(
      page('legal', {
        path: '/terms',
        breadcrumbs: { items: [{ label: 'Home', link: { type: 'custom', url: '/' } }] },
      }),
      { name: 'Volt', origin: 'https://volt.test' },
    );
    expect(schemas.at(-1)?.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://volt.test/' },
    ]);
  });

  it('credits the organization when an article has no author', () => {
    const [article] = schemasOf(page('insurance', { path: '/x' }));
    expect(article?.author).toEqual({ '@id': 'https://affordableplans.net/#organization' });
  });

  it('gives authors, legal and site pages their own types', () => {
    expect(schemasOf(match('authors', author))).toEqual([
      expect.objectContaining({ '@type': 'Person', description: 'Writer.Chicago.' }),
    ]);
    expect(
      schemasOf(
        page('legal', {
          title: 'Privacy Policy',
          path: '/privacy-policy',
          lastUpdated: '2026-12-02T17:39:43.421Z',
        }),
      ),
    ).toEqual([
      expect.objectContaining({
        '@type': 'WebPage',
        name: 'Privacy Policy',
        url: 'https://affordableplans.net/privacy-policy',
        dateModified: '2026-12-02T17:39:43.421Z',
      }),
    ]);
    expect(types(schemasOf(page('about')))).toEqual(['AboutPage']);
    expect(schemasOf(page('blog', { metaTitle: 'Knowledge', path: '/knowledge' }))).toEqual([
      expect.objectContaining({
        '@type': 'CollectionPage',
        name: 'Knowledge',
        url: 'https://affordableplans.net/knowledge',
      }),
    ]);
    // A carrier review is an article (its Product: lib/carriers/pageProduct).
    expect(types(schemasOf(page('carrier', { path: '/c' })))).toEqual(['Article']);
  });

  it("names an outside expert's own employer, else the site's organization", () => {
    const expert = {
      ...author,
      worksForName: ' Insurance Information Institute ',
      worksForUrl: 'https://www.iii.org',
    };
    const [article] = schemasOf(
      page('insurance', { path: '/x', author: [expert], reviewer: [author] }),
    );
    expect((article?.author as Record<string, unknown>[])[0]?.worksFor).toEqual({
      '@type': 'Organization',
      name: 'Insurance Information Institute',
      url: 'https://www.iii.org',
    });
    const reviewer = (article?.mainEntityOfPage as { reviewedBy: Record<string, unknown>[] })
      .reviewedBy[0];
    expect(reviewer?.worksFor).toEqual({ '@id': 'https://affordableplans.net/#organization' });
    // A name alone is enough; a web address that is not one is left out.
    const [page2] = schemasOf(
      page('insurance', {
        path: '/x',
        author: [{ ...author, worksForName: 'Triple-I', worksForUrl: 'iii.org' }],
      }),
    );
    expect((page2?.author as Record<string, unknown>[])[0]?.worksFor).toEqual({
      '@type': 'Organization',
      name: 'Triple-I',
    });
  });

  it('gives people their own job title, profiles and one @id, else their role', () => {
    const titled = {
      ...author,
      jobTitle: ' Licensed agent ',
      linkedInURL: { type: 'custom', url: 'https://www.linkedin.com/in/john' },
      // Not a full web address: left out.
      twitterURL: { type: 'custom', url: '/twitter' },
    };
    const [article] = schemasOf(
      page('insurance', { path: '/x', author: [titled], reviewer: [author] }),
    );
    expect(article?.author).toEqual([
      expect.objectContaining({
        '@id': 'https://affordableplans.net/authors/john-marshall#person',
        jobTitle: 'Licensed agent',
        sameAs: ['https://www.linkedin.com/in/john'],
      }),
    ]);
    const reviewer = (article?.mainEntityOfPage as { reviewedBy: Record<string, unknown>[] })
      .reviewedBy[0];
    expect(reviewer).toMatchObject({ jobTitle: 'Reviewer' });
    expect(reviewer).not.toHaveProperty('sameAs');
    // The author page names the same person.
    expect(schemasOf(match('authors', titled))[0]?.['@id']).toBe(
      'https://affordableplans.net/authors/john-marshall#person',
    );
  });

  it('matches the page’s breadcrumb labels, and does not repeat a Home it was given', () => {
    const crumbs = (items: Record<string, unknown>[]) =>
      schemasOf(page('legal', { path: '/p', breadcrumbs: { items } })).at(-1)?.itemListElement;
    expect(
      crumbs([
        { label: 'Car Insurance', link: { type: 'custom', url: '/homeowners-insurance' } },
        { label: 'Policy' },
      ]),
    ).toEqual([
      expect.objectContaining({ name: 'Home' }),
      expect.objectContaining({ name: 'Homeowners Insurance' }),
      expect.objectContaining({ name: 'Policy', item: 'https://affordableplans.net/p' }),
    ]);
    expect(crumbs([{ label: 'Start', link: { type: 'custom', url: '/' } }])).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Start', item: 'https://affordableplans.net/' },
    ]);
    // No breadcrumbs: no list.
    expect(types(schemasOf(page('legal', { path: '/p' })))).toEqual(['WebPage']);
  });

  it('adds the page’s extra JSON-LD last, and leaves out what cannot be read', () => {
    const extra = JSON.stringify([{ '@type': 'HowTo', name: 'File a claim' }]);
    const schemas = schemasOf(page('legal', { path: '/p', extraSchema: extra }));
    expect(schemas.at(-1)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: 'File a claim',
    });
    expect(types(schemasOf(page('legal', { path: '/p', extraSchema: '{ broken' })))).toEqual([
      'WebPage',
    ]);
    // With the automatic data turned off, it is all the page has.
    expect(
      types(schemasOf(page('legal', { path: '/p', structuredData: 'none', extraSchema: extra }))),
    ).toEqual(['HowTo']);
  });

  it('reads short bios as plain text', () => {
    const [person] = schemasOf(match('authors', { ...author, shortBio: bio('Hi.') }));
    expect(person?.description).toBe('Hi.');
  });
});
