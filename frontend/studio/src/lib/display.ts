import type { StudioField } from '@adstia/sdk';

/** How the read-only fields panel shows values (milestone 2; editing comes in milestone 3). */

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const empty = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === '' ||
  (Array.isArray(value) && value.length === 0);

/** A related document's name: populated (depth 1) or only its id. */
export function relationLabel(value: unknown): string {
  // Polymorphic relationships: { relationTo, value }.
  if (isRecord(value) && 'relationTo' in value && 'value' in value) {
    return `${relationLabel(value.value)} (${String(value.relationTo)})`;
  }
  if (isRecord(value)) {
    for (const key of ['name', 'title', 'filename', 'email', 'path', 'slug']) {
      const text = value[key];
      if (typeof text === 'string' && text) return text;
    }
    return value.id !== undefined ? `#${String(value.id)}` : '(unnamed)';
  }
  return `#${String(value)}`;
}

const formatDate = (value: string, withTime: boolean) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return withTime
    ? date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) +
        ' UTC'
    : date.toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
};

/** A value field (not a list, group or rich text) as text; null when it has no value. */
export function displayValue(field: StudioField, value: unknown): string | null {
  if (field.type === 'checkbox') return value ? 'Yes' : 'No';
  if (empty(value)) return null;
  const many = Array.isArray(value) ? value : [value];
  switch (field.type) {
    case 'select':
    case 'radio':
      return many
        .map((item) => field.options?.find((option) => option.value === item)?.label ?? item)
        .join(', ');
    case 'relationship':
    case 'upload':
      return many.map(relationLabel).join(', ');
    case 'date':
      return many
        .map((item) =>
          formatDate(String(item), field.pickerAppearance !== 'dayOnly' && /T/.test(String(item))),
        )
        .join(', ');
    default:
      return many.map((item) => String(item)).join(', ');
  }
}

interface LexicalNode {
  type?: unknown;
  text?: unknown;
  children?: unknown;
  fields?: unknown;
}

/** The text of a Lexical value, paragraphs separated by a space, cut at `max` characters. */
export function richTextExcerpt(value: unknown, max = 240): string {
  const parts: string[] = [];
  let length = 0;
  const walk = (node: LexicalNode) => {
    if (length >= max) return;
    if (typeof node.text === 'string') {
      parts.push(node.text);
      length += node.text.length;
    }
    if (Array.isArray(node.children)) {
      node.children.forEach((child) => isRecord(child) && walk(child));
      if (node.type === 'paragraph' || node.type === 'heading' || node.type === 'listitem') {
        parts.push(' ');
      }
    }
  };
  if (isRecord(value) && isRecord(value.root)) walk(value.root);
  const text = parts.join('').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** The blocks embedded in a Lexical value, in document order. */
export function embeddedBlocks(value: unknown): { id: string; blockType: string; data: Data }[] {
  const found: { id: string; blockType: string; data: Data }[] = [];
  const walk = (node: LexicalNode) => {
    if (node.type === 'block' && isRecord(node.fields)) {
      const { id, blockType } = node.fields;
      if (typeof id === 'string' && typeof blockType === 'string') {
        found.push({ id, blockType, data: node.fields });
      }
    }
    if (Array.isArray(node.children)) {
      node.children.forEach((child) => isRecord(child) && walk(child));
    }
  };
  if (isRecord(value) && isRecord(value.root)) walk(value.root);
  return found;
}

/** Fields at this data level, through layout fields (row, collapsible, unnamed tabs). */
function dataFields(fields: StudioField[]): StudioField[] {
  return fields.flatMap((field) => {
    if (field.name) return [field];
    if (field.fields) return dataFields(field.fields);
    return (field.tabs ?? []).flatMap((tab) => (tab.name ? [] : dataFields(tab.fields)));
  });
}

/** One line that tells rows apart in a list (Storyblok shows the first text of a block). */
export function rowSummary(fields: StudioField[], row: Data): string | null {
  for (const field of dataFields(fields)) {
    if (field.hidden || !field.name) continue;
    const value = row[field.name];
    if ((field.type === 'text' || field.type === 'textarea') && typeof value === 'string') {
      const text = value.trim();
      if (text) return text.length > 80 ? `${text.slice(0, 79).trimEnd()}…` : text;
    }
  }
  for (const field of dataFields(fields)) {
    if (field.type === 'richText' && field.name) {
      const text = richTextExcerpt(row[field.name], 80);
      if (text) return text;
    }
  }
  return null;
}
