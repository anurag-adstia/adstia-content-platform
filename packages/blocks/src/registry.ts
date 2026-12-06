import type { BlockDefinition } from './define-block.js';

/** A block instance as stored in a page's `layout` field. */
export interface LayoutItem {
  blockType: string;
  id?: string | null;
  blockName?: string | null;
  [key: string]: unknown;
}

export interface LayoutIssue {
  index: number;
  blockType: string;
  message: string;
}

export interface BlockRegistry {
  readonly blocks: ReadonlyMap<string, BlockDefinition>;
  get(slug: string): BlockDefinition | undefined;
  /** Validates every item against its block schema. Used by the AI worker before saving. */
  validateLayout(layout: readonly LayoutItem[]): LayoutIssue[];
}

export function createRegistry(definitions: readonly BlockDefinition[]): BlockRegistry {
  const blocks = new Map<string, BlockDefinition>();
  for (const definition of definitions) {
    if (blocks.has(definition.slug)) {
      throw new Error(`Duplicate block slug "${definition.slug}".`);
    }
    blocks.set(definition.slug, definition);
  }

  return {
    blocks,
    get: (slug) => blocks.get(slug),
    validateLayout(layout) {
      const issues: LayoutIssue[] = [];
      layout.forEach((item, index) => {
        const definition = blocks.get(item.blockType);
        if (!definition) {
          issues.push({ index, blockType: item.blockType, message: 'Unknown block type.' });
          return;
        }
        const { blockType: _blockType, id: _id, blockName: _blockName, ...data } = item;
        const result = definition.schema.safeParse(data);
        if (!result.success) {
          for (const issue of result.error.issues) {
            issues.push({
              index,
              blockType: item.blockType,
              message: `${issue.path.join('.') || '(block)'}: ${issue.message}`,
            });
          }
        }
      });
      return issues;
    },
  };
}
