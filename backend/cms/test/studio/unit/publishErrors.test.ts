import type { StudioField } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import { problemPlace } from '@/studio/lib/publishErrors';

const fields: StudioField[] = [
  { type: 'text', name: 'name', label: 'Name' },
  { type: 'blocks', name: 'body', label: 'Page sections', blocks: [] },
  {
    type: 'collapsible',
    label: 'URL',
    position: 'sidebar',
    fields: [{ type: 'text', name: 'slug', label: 'Slug' }],
  },
];

describe('where a refused publish is shown', () => {
  it('opens Config for a page setting', () => {
    expect(
      problemPlace(fields, [{ path: 'slug', message: 'Add a name or slug before publishing.' }]),
    ).toEqual({
      tab: 'config',
      select: null,
      summary: 'Slug: Add a name or slug before publishing.',
    });
  });

  it('selects the block holding the first problem, and lists a few', () => {
    const place = problemPlace(
      fields,
      [
        { path: 'body.3.groups.0.contentSection.2.content', message: 'Required.' },
        { path: 'name', message: 'Required.' },
        { path: 'body.1.title', message: 'Required.' },
        { path: 'body.2.title', message: 'Required.' },
      ],
      2,
    );
    expect(place).toMatchObject({
      tab: 'edit',
      select: 'body.3.groups.0.contentSection.2',
      summary: 'Content: Required. Name: Required. And 2 more.',
    });
    expect(problemPlace(fields, [{ path: 'name', message: 'Required.' }])?.select).toBeNull();
    expect(problemPlace(fields, [])).toBeNull();
  });
});
