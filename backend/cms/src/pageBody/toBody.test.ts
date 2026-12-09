import { describe, expect, it } from 'vitest';

import { fromBody, toBody, withNewIds } from './toBody';

const richText = { root: { type: 'root', children: [{ type: 'block', fields: { id: 'rt1' } }] } };
const heroSection = {
  heading: 'Car insurance',
  heroAuthor: true,
  heroHighlights: [{ id: 'h1', text: 'Fast' }],
  disclaimer: richText,
};

/** The body's sections without their (random) ids. */
const shapes = (body: Record<string, unknown>[] | undefined) =>
  body?.map(({ id: _id, ...section }) => section);

describe('withNewIds', () => {
  it('gives every array row and block a new id, at every depth, and leaves rich text alone', () => {
    const value = {
      groups: [{ id: 'g1', blocks: [{ id: 'b1', blockType: 'x', text: richText }] }],
    };
    const copy = withNewIds(value);
    const group = copy.groups[0]!;
    expect(group.id).toMatch(/^[0-9a-f]{24}$/);
    expect(group.id).not.toBe('g1');
    expect(group.blocks[0]!.id).not.toBe('b1');
    expect(group.blocks[0]!.text).toBe(richText);
    expect(value.groups[0]!.id).toBe('g1');
  });

  it('keeps plain lists (ids of related documents) as they are', () => {
    expect(withNewIds({ picks: [3, 4] })).toEqual({ picks: [3, 4] });
  });
});

describe('toBody', () => {
  it('moves an insurance guide: hero, intro sections, then its groups with their settings', () => {
    const update = toBody({
      template: 'insurance',
      heroSection,
      pageSection: [{ id: 'p1', blockType: 'pageSection', title: 'Intro' }],
      contentSections: [{ id: 'g1', bgColor: 'white', blocks: [] }],
      showLastUpdatedBelowHero: true,
      relatedMode: 'manual',
      relatedCardLayout: 'list',
      manualRelatedArticles: [7],
    });
    expect(update).toMatchObject({
      pageStyle: 'article',
      schemaType: null,
      blockContext: 'product',
    });
    expect(shapes(update?.body)).toEqual([
      { ...heroSection, blockType: 'hero' },
      { blockType: 'pageSection', title: 'Intro' },
      {
        blockType: 'articleBody',
        groups: [{ id: 'g1', bgColor: 'white', blocks: [] }],
        showLastUpdatedBelowHero: true,
        relatedMode: 'manual',
        relatedCardLayout: 'list',
        manualRelatedArticles: [7],
      },
    ]);
    expect(update?.body[1]!.id).toBe('p1');
  });

  it('keeps the ids in the body (anchors are made from them) and renews the template copies', () => {
    const update = toBody({
      template: 'insurance',
      heroSection,
      pageSection: [{ id: 'p1', blockType: 'pageSection' }],
      contentSections: [{ id: 'g1', blocks: [{ id: 'b1', blockType: 'x' }] }],
    });
    const groups = update?.contentSections as { id: string; blocks: { id: string }[] }[];
    expect(groups[0]!.id).not.toBe('g1');
    expect(groups[0]!.blocks[0]!.id).not.toBe('b1');
    expect((update?.pageSection as { id: string }[])[0]!.id).not.toBe('p1');
    const hero = update?.heroSection as typeof heroSection;
    expect(hero.heroHighlights[0]!.id).not.toBe('h1');
    expect(hero.heading).toBe('Car insurance');
    // Sections made by the move get ids of their own.
    expect(update?.body[0]!.id).toMatch(/^[0-9a-f]{24}$/);
    expect(update?.body[2]!.id).toMatch(/^[0-9a-f]{24}$/);
  });

  it('gives carrier reviews their schema type and context', () => {
    expect(toBody({ template: 'carrier', heroSection })).toMatchObject({
      pageStyle: 'article',
      schemaType: 'Article',
      blockContext: 'carrier',
    });
  });

  it('moves the home page sections as they are', () => {
    const update = toBody({
      template: 'home',
      sections: [{ id: 's1', blockType: 'logoCarousel' }],
    });
    expect(update?.body).toEqual([{ id: 's1', blockType: 'logoCarousel' }]);
    expect((update?.sections as { id: string }[])[0]!.id).not.toBe('s1');
    expect(update).toMatchObject({ pageStyle: 'home', blockContext: 'none' });
  });

  it('moves the about page: hero, then a column section per group', () => {
    const update = toBody({
      template: 'about',
      heroSection,
      aboutSections: [{ id: 'a1', type: 'row', layout: '1', sectionWrapper: [] }],
    });
    expect(shapes(update?.body)?.map((s) => s.blockType)).toEqual(['hero', 'columnSection']);
    expect(update?.body[1]).toMatchObject({ type: 'row', layout: '1', sectionWrapper: [] });
    expect(update).toMatchObject({ pageStyle: 'about', schemaType: 'AboutPage' });
  });

  it('moves the hub and the archive onto their listing blocks', () => {
    const lists = [{ id: 'l1', title: 'Auto', tag: 'auto' }];
    expect(
      shapes(toBody({ template: 'blog', heroSection, articleListing: lists })?.body)?.[1],
    ).toEqual({ blockType: 'articleHub', lists });
    expect(shapes(toBody({ template: 'archive', heroSection })?.body)?.[1]).toEqual({
      blockType: 'articleArchive',
      perPage: 10,
      onlyTemplate: 'insurance',
    });
  });

  it('moves a legal page onto a legal text', () => {
    const update = toBody({
      template: 'legal',
      title: 'Terms',
      subtitle: 'Read me',
      effectiveDate: '2025-01-01T00:00:00.000Z',
      lastUpdated: null,
      content: richText,
    });
    expect(shapes(update?.body)).toEqual([
      {
        blockType: 'legalText',
        title: 'Terms',
        subtitle: 'Read me',
        effectiveDate: '2025-01-01T00:00:00.000Z',
        lastUpdated: null,
        content: richText,
      },
    ]);
    expect(update).toMatchObject({
      pageStyle: 'legal',
      schemaType: 'WebPage',
      blockContext: 'none',
    });
  });

  it('skips a page with a body, and an unknown template', () => {
    expect(toBody({ template: 'home', body: [{ blockType: 'hero' }] })).toBeNull();
    expect(toBody({ template: 'nope' })).toBeNull();
  });
});

describe('fromBody', () => {
  it('empties the body and its settings, and skips a page without one', () => {
    expect(fromBody({ body: [{ blockType: 'hero' }], pageStyle: 'about' })).toEqual({
      body: [],
      pageStyle: null,
      schemaType: null,
      blockContext: null,
    });
    expect(fromBody({ body: [] })).toBeNull();
  });
});
