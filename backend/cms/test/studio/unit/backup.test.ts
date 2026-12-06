import { describe, expect, it } from 'vitest';

import { isStale } from '@/studio/lib/backup';

const at = Date.parse('2026-12-07T10:00:00Z');

describe('unsaved changes kept in the browser', () => {
  it('are offered back when they differ from the page and are newer than its last save', () => {
    expect(
      isStale(
        { at, data: { name: 'Typed' } },
        { name: 'Saved', updatedAt: '2026-12-07T09:59:00Z' },
      ),
    ).toBe(false);
  });

  it('are dropped when the page was saved after them', () => {
    expect(
      isStale(
        { at, data: { name: 'Typed' } },
        { name: 'Someone else', updatedAt: '2026-12-07T10:00:05Z' },
      ),
    ).toBe(true);
  });

  it('are dropped when the page already has them, whatever the key order', () => {
    const text = { root: { type: 'root', children: [], direction: null, format: '' } };
    const reordered = { root: { format: '', direction: null, children: [], type: 'root' } };
    expect(
      isStale(
        { at, data: { content: text } },
        { content: reordered, updatedAt: '2026-12-07T09:00:00Z' },
      ),
    ).toBe(true);
  });
});
