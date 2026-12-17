import type { StudioSchema } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import { groupBlocksPath, liftPlace } from '@/studio/lib/lift';

import { schema as base } from '../fixtures/schema';

/** The fixture with a page body: an Article body whose groups hold content blocks. */
const withBody = (bodyBlocks: string[]): StudioSchema => ({
  ...base,
  pages: [...base.pages, { type: 'blocks', name: 'body', blocks: bodyBlocks }],
  blocks: {
    ...base.blocks,
    hero: { slug: 'hero', labels: { singular: 'Hero', plural: 'Heroes' }, fields: [] },
    articleBody: {
      slug: 'articleBody',
      labels: { singular: 'Article body', plural: 'Article bodies' },
      fields: [
        {
          type: 'array',
          name: 'groups',
          fields: [
            { type: 'blocks', name: 'contentSection', blocks: ['contentSection', 'sources'] },
          ],
        },
      ],
    },
    contentSection: {
      slug: 'contentSection',
      labels: { singular: 'Content Section', plural: 'Content Sections' },
      fields: [{ type: 'text', name: 'anchor' }],
    },
    sources: {
      slug: 'sources',
      labels: { singular: 'Sources', plural: 'Sources' },
      fields: [],
    },
  },
});

const ALL = ['hero', 'articleBody', 'contentSection', 'sources'];
const doc = () => ({
  body: [
    { id: 'h', blockType: 'hero' },
    {
      id: 'art',
      blockType: 'articleBody',
      groups: [
        { id: 'g0', contentSection: [{ id: 'a', blockType: 'contentSection' }] },
        {
          id: 'g1',
          contentSection: [
            { id: 'b', blockType: 'contentSection' },
            { id: 's', blockType: 'sources' },
          ],
        },
      ],
    },
    { id: 'moved', blockType: 'contentSection' },
    { id: 'h2', blockType: 'hero' },
  ],
});

describe('Move to Page sections', () => {
  it('goes after the Article body and the content blocks already after it', () => {
    expect(liftPlace(withBody(ALL), doc(), 'body.1.groups.1.contentSection', 1)).toEqual({
      ok: true,
      at: 3,
      blockType: 'sources',
      articleId: 'art',
      groupId: 'g1',
    });
  });

  it('is offered only for blocks of an Article body’s groups', () => {
    const schema = withBody(ALL);
    expect(liftPlace(schema, doc(), 'body', 2)).toBeNull();
    expect(liftPlace(schema, doc(), 'contentSections.0.contentSection', 0)).toBeNull();
    expect(liftPlace(schema, doc(), 'body.1.groups.0.contentSection', 5)).toBeNull();
  });

  it('says why when the page type does not allow the block in its sections', () => {
    expect(
      liftPlace(withBody(['hero', 'articleBody']), doc(), 'body.1.groups.0.contentSection', 0),
    ).toEqual({ ok: false, reason: 'This page type does not allow it in Page sections' });
  });

  it('goes by what the page type allows, not by the blocks already there', () => {
    const schema = withBody(ALL);
    const body = schema.pages.find((field) => field.name === 'body')!;
    body.addable = ['hero', 'articleBody'];
    expect(liftPlace(schema, doc(), 'body.1.groups.0.contentSection', 0)).toMatchObject({
      ok: false,
    });
  });

  it('finds the group again by ids after paths moved', () => {
    const moved = doc();
    moved.body.unshift({ id: 'new', blockType: 'hero' });
    expect(groupBlocksPath(moved, 'art', 'g1')).toBe('body.2.groups.1.contentSection');
    expect(groupBlocksPath(moved, 'art', 'gone')).toBeNull();
    expect(groupBlocksPath({ body: [] }, 'art', 'g1')).toBeNull();
  });
});
