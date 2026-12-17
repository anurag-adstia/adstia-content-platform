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
      { source: 'adstia-preview', type: 'link', href: '/car-insurance/gap?x=1#cost' },
      { source: 'adstia-preview', type: 'link', href: '/' },
      { source: 'adstia-preview', type: 'link', href: 'https://www.geico.com/auto/' },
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
      // Links: a site path or an http(s) URL, nothing a browser would run or hand elsewhere.
      { source: 'adstia-preview', type: 'link', href: 'javascript:alert(1)' },
      { source: 'adstia-preview', type: 'link', href: 'data:text/html,x' },
      { source: 'adstia-preview', type: 'link', href: 'mailto:a@b.example' },
      { source: 'adstia-preview', type: 'link', href: '//evil.example/x' },
      { source: 'adstia-preview', type: 'link', href: '/\\evil.example' },
      { source: 'adstia-preview', type: 'link', href: 'car-insurance' },
      { source: 'adstia-preview', type: 'link', href: '' },
      { source: 'adstia-preview', type: 'link', href: `/${'a'.repeat(3000)}` },
      { source: 'adstia-preview', type: 'link', href: 3 },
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

  it('passes block bar actions, and only known ones (studio-admin.md §24)', () => {
    expect(
      parsePreviewMessage({
        source: 'adstia-preview',
        type: 'action',
        path: 'layout.2',
        action: 'up',
        x: 1,
      }),
    ).toEqual({ source: 'adstia-preview', type: 'action', path: 'layout.2', action: 'up' });
    expect(
      parsePreviewMessage({
        source: 'adstia-preview',
        type: 'action',
        path: 'layout.2',
        action: 'eval',
      }),
    ).toBeNull();
    expect(
      parsePreviewMessage({ source: 'adstia-preview', type: 'action', path: 2, action: 'up' }),
    ).toBeNull();
    // ✨ on the bar: the AI chat for that block (studio-ai.md §9).
    expect(
      parsePreviewMessage({
        source: 'adstia-preview',
        type: 'action',
        path: 'layout.2',
        action: 'ai',
      }),
    ).toEqual({ source: 'adstia-preview', type: 'action', path: 'layout.2', action: 'ai' });
  });

  it('parses block tools: true or a reason per known action', () => {
    const tools = {
      path: 'layout.2',
      label: 'Carrier Cards',
      parent: 'Page',
      actions: { up: true, down: 'Already last', paste: 'Nothing copied' },
    };
    expect(parseStudioMessage({ source: 'adstia-studio', type: 'tools', tools })).toEqual({
      source: 'adstia-studio',
      type: 'tools',
      tools,
    });
    expect(parseStudioMessage({ source: 'adstia-studio', type: 'tools', tools: null })).toEqual({
      source: 'adstia-studio',
      type: 'tools',
      tools: null,
    });
    for (const bad of [
      { ...tools, actions: { run: true } },
      { ...tools, actions: { parent: true } },
      { ...tools, actions: { up: 1 } },
      { ...tools, parent: 3 },
      { ...tools, label: 'x'.repeat(501) },
    ]) {
      expect(parseStudioMessage({ source: 'adstia-studio', type: 'tools', tools: bad })).toBeNull();
    }
  });
});
