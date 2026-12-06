import { describe, expect, it } from 'vitest';

import { updateAction } from './activity';

describe('updateAction', () => {
  const drafts = (transition: Parameters<typeof updateAction>[0] & { drafts: true }) =>
    updateAction(transition);

  it('records draft saves as updates, even when the draft has a new slug', () => {
    expect(drafts({ drafts: true, transition: { kind: 'none' }, livePath: '/a' })).toBe('updated');
  });

  it('records publishing, and republishing at the same path', () => {
    expect(
      drafts({ drafts: true, transition: { kind: 'published', oldPath: null }, livePath: '/a' }),
    ).toBe('published');
    expect(
      drafts({ drafts: true, transition: { kind: 'published', oldPath: '/a' }, livePath: '/a' }),
    ).toBe('published');
  });

  it('records a live page that now sits at another path as moved', () => {
    expect(
      drafts({ drafts: true, transition: { kind: 'published', oldPath: '/a' }, livePath: '/b' }),
    ).toBe('moved');
  });

  it('records unpublishing', () => {
    expect(
      drafts({ drafts: true, transition: { kind: 'unpublished', oldPath: '/a' }, livePath: '/a' }),
    ).toBe('unpublished');
  });

  it('records folders by their path', () => {
    expect(updateAction({ drafts: false, pathBefore: '/a', pathAfter: '/a' })).toBe('updated');
    expect(updateAction({ drafts: false, pathBefore: '/a', pathAfter: '/b' })).toBe('moved');
  });
});
