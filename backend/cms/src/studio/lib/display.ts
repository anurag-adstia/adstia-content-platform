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
