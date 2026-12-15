import type { StudioField } from '@adstia/sdk';

import { dataFields } from '@/studio/lib/selection';

/** Short descriptions of rows and rich text, for the lists in the fields panel. */

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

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

/** The text of the first top-level heading (of `tag`, e.g. "h2", if given) of a Lexical value. */
export function richTextHeading(value: unknown, tag?: string): string {
  if (!isRecord(value) || !isRecord(value.root) || !Array.isArray(value.root.children)) return '';
  const heading = value.root.children.find(
    (node) => isRecord(node) && node.type === 'heading' && (!tag || node.tag === tag),
  );
  return heading ? richTextExcerpt({ root: heading }, 80) : '';
}

const cut = (text: string) => (text.length > 80 ? `${text.slice(0, 79).trimEnd()}…` : text);

/**
 * One line that tells rows apart in a list (Storyblok shows the first text of a block): its first
 * text field, else the first heading of its text, else the start of its text.
 * An anchor ("TOC3") comes last: it tells an editor little. A row the website's table of contents
 * lists (a Content Section ticked for it, with an H2: frontend article.tsx tocItems) shows
 * "Contents · <its H2>", the entry it makes.
 */
export function rowSummary(fields: StudioField[], row: Data): string | null {
  const data = dataFields(fields).filter((field) => !field.hidden && field.name);
  const textOf = (field: StudioField) => {
    const value = row[field.name!];
    return (field.type === 'text' || field.type === 'textarea') && typeof value === 'string'
      ? value.trim()
      : '';
  };
  const richTexts = data.filter((field) => field.type === 'richText');
  // Only a Content Section of a section group is listed (not one nested in text).
  if (row.blockType === 'contentSection' && row.includeTableContent === true) {
    const entry = richTexts.map((field) => richTextHeading(row[field.name!], 'h2')).find(Boolean);
    if (entry) return `Contents · ${entry}`;
  }
  return (
    cut(
      data
        .filter((field) => field.name !== 'anchor')
        .map(textOf)
        .find(Boolean) ?? '',
    ) ||
    richTexts.map((field) => richTextHeading(row[field.name!])).find(Boolean) ||
    richTexts.map((field) => richTextExcerpt(row[field.name!], 80)).find(Boolean) ||
    cut(
      data
        .filter((field) => field.name === 'anchor')
        .map(textOf)
        .find(Boolean) ?? '',
    ) ||
    null
  );
}
