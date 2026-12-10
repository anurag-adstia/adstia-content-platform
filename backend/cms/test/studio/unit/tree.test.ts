import { describe, expect, it } from 'vitest';

import {
  blockLists,
  buildTree,
  flatten,
  insertPointFor,
  listFieldAt,
  type TreeNode,
} from '@/studio/lib/tree';

import { homeDoc, schema } from '../fixtures/schema';

/** [kind, path, label] of every node, indented by depth. */
const outline = (nodes: TreeNode[], depth = 0): string[] =>
  nodes.flatMap((node) => [
    `${'  '.repeat(depth)}${node.kind} ${node.path} ${node.label}`,
    ...outline(node.children, depth + 1),
  ]);

describe('buildTree', () => {
  it('lists every list with its rows, blocks in text included, and skips hidden lists', () => {
    expect(outline(buildTree(schema, homeDoc()))).toEqual([
      'list sections Sections',
      '  row sections.0 Home hero',
      '  row sections.1 Page section',
      '    list sections.1.innerSection Inner section',
      '      row sections.1.innerSection.0 Logo carousel',
      '      row sections.1.innerSection.1 Tabs',
      '        list sections.1.innerSection.1.items Items',
      '          row sections.1.innerSection.1.items.0 Items 1',
      '            embedded sections.1.innerSection.1.items.0.content#emb Logo carousel',
      'list contentSections Content sections',
      '  row contentSections.0 Section group 1',
      '    list contentSections.0.blocks Blocks',
    ]);
  });

  it('follows the template: a home page has no hero, an insurance page no sections', () => {
    const tree = buildTree(schema, { ...homeDoc(), template: 'insurance' });
    expect(tree.map((node) => node.path)).toEqual(['contentSections']);
  });

  it('gives rows their list, position and summary', () => {
    const row = flatten(buildTree(schema, homeDoc())).find((node) => node.path === 'sections.1');
    expect(row).toMatchObject({
      kind: 'row',
      summary: 'Why us',
      list: { path: 'sections', index: 1, length: 2, field: { name: 'sections' } },
    });
  });

  it('shows a group only when it holds a list', () => {
    const doc = { ...homeDoc(), template: 'insurance', heroSection: { heading: 'Hi' } };
    expect(flatten(buildTree(schema, doc)).some((node) => node.path === 'heroSection')).toBe(false);
  });
});

describe('insert points', () => {
  it('finds list fields only for lists', () => {
    expect(listFieldAt(schema, homeDoc(), 'sections')?.name).toBe('sections');
    expect(listFieldAt(schema, homeDoc(), 'sections.1.innerSection')?.type).toBe('blocks');
    expect(listFieldAt(schema, homeDoc(), 'contentSections')?.type).toBe('array');
    expect(listFieldAt(schema, homeDoc(), 'sections.1')).toBeNull();
    expect(listFieldAt(schema, homeDoc(), 'seo')).toBeNull();
  });

  it('adds after the selected block, or the block around the selection', () => {
    const doc = homeDoc();
    expect(insertPointFor(schema, doc, 'sections.0')).toEqual({ list: 'sections', at: 1 });
    expect(insertPointFor(schema, doc, 'sections.1.innerSection.0')).toEqual({
      list: 'sections.1.innerSection',
      at: 1,
    });
    // Inside an array row of a block, and in a block in text: after the enclosing block.
    expect(insertPointFor(schema, doc, 'sections.1.innerSection.1.items.0')).toEqual({
      list: 'sections.1.innerSection',
      at: 2,
    });
    expect(insertPointFor(schema, doc, 'sections.1.innerSection.1.items.0.content#emb')).toEqual({
      list: 'sections.1.innerSection',
      at: 2,
    });
    // A selected blocks list: at its end.
    expect(insertPointFor(schema, doc, 'sections')).toEqual({ list: 'sections', at: 2 });
    expect(insertPointFor(schema, doc, 'contentSections.0.blocks')).toEqual({
      list: 'contentSections.0.blocks',
      at: 0,
    });
  });

  it('has no insert point outside a blocks list', () => {
    expect(insertPointFor(schema, homeDoc(), null)).toBeNull();
    expect(insertPointFor(schema, homeDoc(), 'contentSections.0')).toBeNull();
    expect(insertPointFor(schema, homeDoc(), 'seo')).toBeNull();
  });

  it('names every blocks list for the choice', () => {
    expect(blockLists(buildTree(schema, homeDoc()))).toEqual([
      { path: 'sections', label: 'Sections', rows: 2 },
      { path: 'sections.1.innerSection', label: 'Page section › Inner section', rows: 2 },
      { path: 'contentSections.0.blocks', label: 'Section group 1 › Blocks', rows: 0 },
    ]);
  });
});
