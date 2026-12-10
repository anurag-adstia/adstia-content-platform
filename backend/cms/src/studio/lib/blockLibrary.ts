import type { StudioField, StudioSchema } from '@adstia/sdk';

import { dataFields, fieldLabel } from '@/studio/lib/selection';

/**
 * The Block library (studio-admin.md §15): a read-only catalogue of the blocks editors can add,
 * where each can go, its fields, and the site's pages that use it. Blocks stay in code (§9).
 */

/** A page of the site that uses a block. */
export interface BlockUser {
  id: number;
  name: string;
  path: string | null;
}

export interface LibraryBlock {
  slug: string;
  label: string;
  /** Where it can be added: "Page sections", "Tabs › Items", "Content (rich text)". */
  places: string[];
  fields: { label: string; type: string; required: boolean }[];
  pages: BlockUser[];
}

/** Every block type anywhere in a value: block rows and blocks inside rich text alike. */
export function blockTypesIn(value: unknown, found = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) blockTypesIn(item, found);
  } else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.blockType === 'string') found.add(record.blockType);
    for (const item of Object.values(record)) blockTypesIn(item, found);
  }
  return found;
}

/** Where each block can be added, by block slug. */
export function blockPlaces(schema: StudioSchema): Map<string, string[]> {
  const places = new Map<string, string[]>();
  const add = (slug: string, place: string) => {
    const list = places.get(slug) ?? [];
    if (!list.includes(place)) list.push(place);
    places.set(slug, list);
  };
  const walk = (fields: StudioField[], prefix: string[]) => {
    for (const field of dataFields(fields)) {
      const here = [...prefix, fieldLabel(field)];
      if (field.blocks) {
        const label =
          field.type === 'richText' ? `${here.join(' › ')} (rich text)` : here.join(' › ');
        for (const slug of field.blocks) add(slug, label);
      }
      if (field.fields && field.type !== 'blocks') walk(field.fields, here);
    }
  };
  walk(schema.pages, []);
  for (const block of Object.values(schema.blocks)) walk(block.fields, [block.labels.singular]);
  return places;
}

/** The catalogue: every block, sorted by name, with its places, fields and pages. */
export function libraryBlocks(
  schema: StudioSchema,
  usage: Map<string, BlockUser[]>,
): LibraryBlock[] {
  const places = blockPlaces(schema);
  return Object.values(schema.blocks)
    .map((block) => ({
      slug: block.slug,
      label: block.labels.singular,
      places: places.get(block.slug) ?? [],
      fields: dataFields(block.fields)
        .filter((field) => !field.hidden && !field.system)
        .map((field) => ({
          label: fieldLabel(field),
          type: field.type,
          required: Boolean(field.required),
        })),
      pages: usage.get(block.slug) ?? [],
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** Which of `pages` use each block. */
export function blockUsage(pages: Record<string, unknown>[]): Map<string, BlockUser[]> {
  const usage = new Map<string, BlockUser[]>();
  for (const page of pages) {
    const user: BlockUser = {
      id: Number(page.id),
      name: typeof page.name === 'string' && page.name ? page.name : `Page #${String(page.id)}`,
      path: typeof page.path === 'string' ? page.path : null,
    };
    for (const slug of blockTypesIn(page)) usage.set(slug, [...(usage.get(slug) ?? []), user]);
  }
  return usage;
}
