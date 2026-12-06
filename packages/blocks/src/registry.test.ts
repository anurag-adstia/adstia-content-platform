import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createRegistry, defineBlock } from './index.js';

const hero = defineBlock({
  slug: 'hero',
  label: 'Hero',
  category: 'sections',
  schema: z.object({ heading: z.string().min(1), subheading: z.string().optional() }),
});

describe('defineBlock', () => {
  it('rejects slugs that are not camelCase', () => {
    expect(() =>
      defineBlock({ slug: 'Hero-Banner', label: 'x', category: 'sections', schema: z.object({}) }),
    ).toThrow(/camelCase/);
  });
});

describe('createRegistry', () => {
  it('rejects duplicate slugs', () => {
    expect(() => createRegistry([hero, hero])).toThrow(/Duplicate/);
  });

  it('accepts a valid layout, ignoring Payload metadata', () => {
    const registry = createRegistry([hero]);
    expect(
      registry.validateLayout([{ blockType: 'hero', id: 'a1', blockName: null, heading: 'Hi' }]),
    ).toEqual([]);
  });

  it('reports unknown blocks and invalid fields with their index', () => {
    const registry = createRegistry([hero]);
    const issues = registry.validateLayout([
      { blockType: 'hero', heading: '' },
      { blockType: 'carousel' },
    ]);
    expect(issues).toHaveLength(2);
    expect(issues[0]).toMatchObject({ index: 0, blockType: 'hero' });
    expect(issues[0]?.message).toMatch(/^heading:/);
    expect(issues[1]).toEqual({ index: 1, blockType: 'carousel', message: 'Unknown block type.' });
  });
});
