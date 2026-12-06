import type { z } from 'zod';

export type BlockCategory = 'sections' | 'content' | 'media' | 'data' | 'forms' | 'layout';

export interface BlockDefinition<
  TSlug extends string = string,
  TSchema extends z.ZodObject = z.ZodObject,
> {
  /** Stored as `blockType` in Payload. Never rename once content exists. */
  slug: TSlug;
  label: string;
  category: BlockCategory;
  /** Single source of truth for the block's data: Payload fields, renderer props and AI output. */
  schema: TSchema;
  /** Public path of the picker thumbnail, served by the cms. */
  thumbnail?: string;
  ai?: {
    /** One sentence telling the model when to use this block. */
    describe: string;
  };
}

export type BlockData<TBlock extends BlockDefinition> = z.infer<TBlock['schema']>;

const SLUG_PATTERN = /^[a-z][a-zA-Z0-9]*$/;

export function defineBlock<TSlug extends string, TSchema extends z.ZodObject>(
  definition: BlockDefinition<TSlug, TSchema>,
): BlockDefinition<TSlug, TSchema> {
  if (!SLUG_PATTERN.test(definition.slug)) {
    throw new Error(`Block slug "${definition.slug}" must be camelCase and start with a letter.`);
  }
  return Object.freeze(definition);
}
