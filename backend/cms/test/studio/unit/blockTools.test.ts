import { describe, expect, it } from 'vitest';

import { blockTools, textBlockAt } from '@/studio/lib/blockTools';
import { resolveSelection } from '@/studio/lib/selection';

import { homeDoc, schema } from '../fixtures/schema';

/** The bar for `path` in the fixture page; `paste` answers pasteProblem. */
const toolsFor = (path: string | null, paste: string | null = 'Nothing copied yet.') => {
  const doc = homeDoc();
  const crumbs = resolveSelection(schema, doc, path)?.crumbs ?? [];
  return blockTools(schema, doc, path, crumbs, () => paste);
};

describe('the bar on the selected block (studio-admin.md §24)', () => {
  it('offers a list block what its ⋯ menu does, greyed out with reasons', () => {
    expect(toolsFor('sections.0')).toEqual({
      path: 'sections.0',
      label: 'Home hero',
      parent: 'Home',
      actions: {
        up: 'Already first',
        down: true,
        duplicate: true,
        copy: true,
        paste: 'Nothing copied yet.',
        save: true,
        delete: true,
      },
    });
    expect(toolsFor('sections.1', null)?.actions).toMatchObject({
      up: true,
      down: 'Already last',
      paste: true,
    });
  });

  it('names the parent block for a nested block', () => {
    expect(toolsFor('sections.1.innerSection.1')).toMatchObject({
      label: 'Tabs',
      parent: 'Page section',
    });
  });

  it('saves rows of top-level lists only (Section groups), as the row menu does', () => {
    expect(toolsFor('contentSections.0')?.actions.save).toBe(true);
    expect(toolsFor('sections.1.innerSection.1.items.0')?.actions.save).toBeUndefined();
  });

  it('moves a block in rich text among the text, and has no Paste there', () => {
    const tools = toolsFor('sections.1.innerSection.1.items.0.content#emb')!;
    expect(tools.actions).toEqual({
      up: true,
      down: true,
      duplicate: true,
      copy: true,
      save: true,
      delete: true,
    });
  });

  it('offers only the parent for an area that is not a row', () => {
    expect(toolsFor('seo')).toMatchObject({ parent: 'Home', actions: {} });
  });

  it('is nothing without a selection, or for a stale one', () => {
    expect(toolsFor(null)).toBeNull();
    expect(blockTools(schema, homeDoc(), 'sections.9', [], () => null)).toBeNull();
  });
});

describe('textBlockAt', () => {
  it('reads a block in text only from the last part of a path', () => {
    expect(textBlockAt('body.2.text#abc')).toEqual({ field: 'body.2.text', id: 'abc' });
    // A row of a list inside a block in text is a row, not a block in text.
    expect(textBlockAt('body.2.text#abc.items.1')).toBeNull();
    expect(textBlockAt('body.2.text#abc.items.1.answer#def')).toEqual({
      field: 'body.2.text#abc.items.1.answer',
      id: 'def',
    });
    expect(textBlockAt('body.2')).toBeNull();
  });
});
