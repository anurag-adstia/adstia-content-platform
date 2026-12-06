import type { StudioBlock, StudioField, StudioSchema } from '@adstia/sdk';

/**
 * What a selected path points at (docs/architecture/studio.md §4.2, milestone 2).
 *
 * Paths are Payload field paths, the ones the preview sends: "sections.1.innerSection.0",
 * "heroSection", "contentSections.2", and for a block embedded in rich text
 * "<rich text path>#<block id>". Layout fields (row, collapsible, unnamed tabs) are not part of a
 * path; named groups and named tabs are.
 */

type Data = Record<string, unknown>;

export interface Crumb {
  /** null: the page itself. */
  path: string | null;
  label: string;
  kind: 'page' | 'block' | 'field';
}

export type Target =
  | { kind: 'page'; path: null; fields: StudioField[]; data: Data }
  | { kind: 'block'; path: string; block: StudioBlock; fields: StudioField[]; data: Data }
  /** A field area: a group, a named tab, an array row, or a whole array or blocks field. */
  | { kind: 'field'; path: string; field: StudioField; fields: StudioField[]; data: Data };

export interface Selection {
  crumbs: Crumb[];
  target: Target;
}

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** "detailedCarrierCardItem" → "Detailed carrier card item". */
export const humanize = (name: string) => {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const fieldLabel = (field: Pick<StudioField, 'label' | 'name'>) =>
  (typeof field.label === 'string' && field.label) || humanize(field.name ?? '');

export const blockLabel = (schema: StudioSchema, blockType: unknown) =>
  typeof blockType === 'string'
    ? (schema.blocks[blockType]?.labels.singular ?? humanize(blockType))
    : 'Block';

/** Fields at this data level, through layout fields (row, collapsible, unnamed tabs). */
export function dataFields(fields: StudioField[]): StudioField[] {
  return fields.flatMap((field) => {
    if (field.name) return [field];
    if (field.fields) return dataFields(field.fields);
    return (field.tabs ?? []).flatMap((tab) =>
      tab.name
        ? [{ type: 'group' as const, name: tab.name, label: tab.label, fields: tab.fields }]
        : dataFields(tab.fields),
    );
  });
}

/**
 * The field called `name` at this data level, looking through layout fields. A named tab acts
 * as a group of its fields.
 */
export function findField(fields: StudioField[], name: string): StudioField | null {
  for (const field of fields) {
    if (field.name === name) return field;
    if (!field.name && field.fields) {
      const found = findField(field.fields, name);
      if (found) return found;
    }
    for (const tab of field.tabs ?? []) {
      if (tab.name === name) {
        return { type: 'group', name: tab.name, label: tab.label, fields: tab.fields };
      }
      if (!tab.name) {
        const found = findField(tab.fields, name);
        if (found) return found;
      }
    }
  }
  return null;
}

/** The block node with this id in a Lexical rich-text value. */
export function findEmbeddedBlock(value: unknown, id: string): Data | null {
  const walk = (node: unknown): Data | null => {
    if (!isRecord(node)) return null;
    if (node.type === 'block' && isRecord(node.fields) && node.fields.id === id) return node.fields;
    if (!Array.isArray(node.children)) return null;
    for (const child of node.children) {
      const found = walk(child);
      if (found) return found;
    }
    return null;
  };
  return isRecord(value) ? walk(value.root) : null;
}

/** "a.1.b#x" → [{ name: 'a' }, { name: '1' }, { name: 'b', embedded: 'x' }] */
const segmentsOf = (path: string) =>
  path.split('.').map((segment) => {
    const hash = segment.indexOf('#');
    return hash === -1
      ? { name: segment, embedded: undefined }
      : { name: segment.slice(0, hash), embedded: segment.slice(hash + 1) };
  });

const isIndex = (segment: string) => /^(0|[1-9]\d*)$/.test(segment);

const pageCrumb = (doc: Data): Crumb => ({
  path: null,
  label: typeof doc.name === 'string' && doc.name ? doc.name : 'Page',
  kind: 'page',
});

/** The page itself: what the panel shows when nothing is selected. */
export const pageSelection = (schema: StudioSchema, doc: Data): Selection => ({
  crumbs: [pageCrumb(doc)],
  target: { kind: 'page', path: null, fields: schema.pages, data: doc },
});

/**
 * Resolves a path against the schema and the page's data: the breadcrumb (the page, every block
 * on the way, then the selected field area) and what to show. Null when the path does not lead
 * anywhere in this page (stale after an edit, or not from this page).
 */
export function resolveSelection(
  schema: StudioSchema,
  doc: Data,
  path: string | null,
): Selection | null {
  if (path === null) return pageSelection(schema, doc);
  if (!path) return null;

  const crumbs: Crumb[] = [pageCrumb(doc)];
  let fields = schema.pages;
  let data: Data = doc;
  let target: Target | null = null;
  const done: string[] = [];
  const segments = segmentsOf(path);

  for (let i = 0; i < segments.length; i++) {
    const { name, embedded } = segments[i]!;
    const field = findField(fields, name);
    if (!field || !field.name) return null;
    done.push(embedded === undefined ? name : `${name}#${embedded}`);
    const here = done.join('.');
    const value = data[name];

    if (embedded !== undefined) {
      if (field.type !== 'richText') return null;
      const row = findEmbeddedBlock(value, embedded);
      const block = row && schema.blocks[String(row.blockType)];
      if (!row || !block || !field.blocks?.includes(block.slug)) return null;
      crumbs.push({ path: here, label: block.labels.singular, kind: 'block' });
      ({ fields, data } = { fields: block.fields, data: row });
      target = { kind: 'block', path: here, block, fields, data };
      continue;
    }

    if (field.type === 'group') {
      if (!isRecord(value)) return null;
      ({ fields, data } = { fields: field.fields ?? [], data: value });
      target = { kind: 'field', path: here, field, fields, data };
      continue;
    }

    if (field.type === 'array' || field.type === 'blocks') {
      const next = segments[i + 1];
      if (!next) {
        // The whole list: shown as its rows.
        target = { kind: 'field', path: here, field, fields: [field], data };
        continue;
      }
      if (next.embedded !== undefined || !isIndex(next.name) || !Array.isArray(value)) return null;
      const row = value[Number(next.name)];
      if (!isRecord(row)) return null;
      i++;
      done.push(next.name);
      const rowPath = done.join('.');
      if (field.type === 'blocks') {
        const block = schema.blocks[String(row.blockType)];
        if (!block || !field.blocks?.includes(block.slug)) return null;
        crumbs.push({ path: rowPath, label: block.labels.singular, kind: 'block' });
        ({ fields, data } = { fields: block.fields, data: row });
        target = { kind: 'block', path: rowPath, block, fields, data };
      } else {
        const label = `${field.labels?.singular ?? fieldLabel(field)} ${Number(next.name) + 1}`;
        ({ fields, data } = { fields: field.fields ?? [], data: row });
        target = { kind: 'field', path: rowPath, field: { ...field, label }, fields, data };
      }
      continue;
    }

    // A plain value (text, number, …) is not something to select.
    return null;
  }

  if (!target) return null;
  if (target.kind === 'field') {
    crumbs.push({ path: target.path, label: fieldLabel(target.field), kind: 'field' });
  }
  return { crumbs, target };
}
