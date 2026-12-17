/**
 * Builders for Lexical rich-text values, for seeds and tests. Matches what the admin editor
 * stores for plain text.
 */
type Node = Record<string, unknown>;

const text = (value: string): Node => ({
  type: 'text',
  text: value,
  format: 0,
  style: '',
  mode: 'normal',
  detail: 0,
  version: 1,
});

const element = (type: string, children: Node[], extra: Node = {}): Node => ({
  type,
  format: '',
  indent: 0,
  version: 1,
  direction: 'ltr',
  children,
  ...extra,
});

export const paragraph = (value: string): Node =>
  element('paragraph', [text(value)], { textFormat: 0 });

export const heading = (tag: 'h2' | 'h3', value: string): Node =>
  element('heading', [text(value)], { tag });

/** A rich-text value from top-level nodes (strings become paragraphs). */
export const richText = (...nodes: (string | Node)[]) => ({
  root: {
    type: 'root',
    format: '' as const,
    indent: 0,
    version: 1,
    direction: 'ltr' as const,
    children: nodes.map((node) => (typeof node === 'string' ? paragraph(node) : node)) as {
      type: string;
      version: number;
      [k: string]: unknown;
    }[],
  },
});
