import { describe, expect, it } from 'vitest';

import { parsePreviewMessage, parseStudioMessage } from './studio.js';

describe('studio protocol', () => {
  const block = { path: 'layout.0', kind: 'block', name: 'heroSection' };

  it('accepts well-formed preview messages', () => {
    for (const message of [
      { source: 'adstia-preview', type: 'ready', pageId: 1, blocks: [block] },
      { source: 'adstia-preview', type: 'hover', block: null },
      { source: 'adstia-preview', type: 'select', block },
      { source: 'adstia-preview', type: 'insert', path: 'layout.0', where: 'before' },
      { source: 'adstia-preview', type: 'insert', path: 'a.2.b.10', where: 'after' },
    ]) {
      expect(parsePreviewMessage(message)).toEqual(message);
    }
  });

  it('rejects anything else', () => {
    for (const data of [
      null,
      'select',
      { source: 'adstia-studio', type: 'select', block },
      { source: 'adstia-preview', type: 'select', block: { path: 1 } },
      { source: 'adstia-preview', type: 'select', block: { path: 'a', kind: 'other', name: 'x' } },
      { source: 'adstia-preview', type: 'ready', pageId: '1', blocks: [] },
      { source: 'adstia-preview', type: 'navigate', url: 'https://evil.example' },
      // An insert point is always a row of a list, before or after it.
      { source: 'adstia-preview', type: 'insert', path: 'layout', where: 'after' },
      { source: 'adstia-preview', type: 'insert', path: 'a.b#x', where: 'after' },
      { source: 'adstia-preview', type: 'insert', path: 'layout.01', where: 'after' },
      { source: 'adstia-preview', type: 'insert', path: 'layout.0', where: 'inside' },
    ]) {
      expect(parsePreviewMessage(data)).toBeNull();
    }
  });

  it('parses studio messages, keeping only known fields', () => {
    expect(parseStudioMessage({ source: 'adstia-studio', type: 'refresh', extra: 1 })).toEqual({
      source: 'adstia-studio',
      type: 'refresh',
    });
    expect(parseStudioMessage({ source: 'adstia-studio', type: 'select', path: null })).toEqual({
      source: 'adstia-studio',
      type: 'select',
      path: null,
    });
    expect(parseStudioMessage({ source: 'adstia-studio', type: 'select', path: 3 })).toBeNull();
    expect(parseStudioMessage({ source: 'adstia-preview', type: 'refresh' })).toBeNull();
  });

  it('keeps only the known fields of an insert message', () => {
    expect(
      parsePreviewMessage({
        source: 'adstia-preview',
        type: 'insert',
        path: 'layout.1',
        where: 'after',
        extra: '<script>',
      }),
    ).toEqual({ source: 'adstia-preview', type: 'insert', path: 'layout.1', where: 'after' });
  });
});
