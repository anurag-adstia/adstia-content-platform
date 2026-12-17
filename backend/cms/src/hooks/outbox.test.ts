import { describe, expect, it } from 'vitest';

import { liveTransition } from './outbox';

const row = (status: string, path: string | null, updatedAt: string) => ({
  status,
  path,
  updatedAt,
});

describe('liveTransition', () => {
  it('publishes a new or a draft document', () => {
    expect(liveTransition(null, row('published', '/a', 't1'))).toEqual({
      kind: 'published',
      oldPath: null,
    });
    expect(liveTransition(row('draft', '/a', 't1'), row('published', '/a', 't2'))).toEqual({
      kind: 'published',
      oldPath: null,
    });
  });

  it('reports the old path when a live document is republished', () => {
    expect(liveTransition(row('published', '/a', 't1'), row('published', '/b', 't2'))).toEqual({
      kind: 'published',
      oldPath: '/a',
    });
  });

  it('ignores draft-only saves, which leave the live row untouched', () => {
    expect(liveTransition(row('published', '/a', 't1'), row('published', '/a', 't1'))).toEqual({
      kind: 'none',
    });
    expect(liveTransition(null, row('draft', '/a', 't1'))).toEqual({ kind: 'none' });
    expect(liveTransition(row('draft', '/a', 't1'), row('draft', '/a', 't2'))).toEqual({
      kind: 'none',
    });
  });

  it('reports unpublishing', () => {
    expect(liveTransition(row('published', '/a', 't1'), row('draft', '/a', 't2'))).toEqual({
      kind: 'unpublished',
      oldPath: '/a',
    });
  });
});
