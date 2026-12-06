import { describe, expect, it } from 'vitest';

import { parsePreviewMessage, parseStudioMessage } from './studio.js';

describe('studio protocol', () => {
  const block = { path: 'layout.0', kind: 'block', name: 'heroSection' };

  it('accepts well-formed preview messages', () => {
    for (const message of [
      { source: 'adstia-preview', type: 'ready', pageId: 1, blocks: [block] },
      { source: 'adstia-preview', type: 'hover', block: null },
      { source: 'adstia-preview', type: 'select', block },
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
});
