/**
 * Section anchors a link can jump to (studio-admin.md §22): the `anchor` of every block on a
 * page that has one: Content Sections in their own field, other blocks in Style (§26). The
 * website renders it as the block's id. Pure.
 */

export interface PageAnchor {
  anchor: string;
  /** The section's first heading, else its anchor. */
  label: string;
}

type Data = Record<string, unknown>;
const isObject = (value: unknown): value is Data =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** An anchor as the website writes it into the id: no leading "#", trimmed. */
export const cleanAnchor = (value: unknown): string =>
  typeof value === 'string' ? value.trim().replace(/^#+/, '').trim() : '';

/** What an anchor may hold: letters, digits, "-", "_", "." and ":" (no spaces). */
export const isAnchor = (value: string) => /^[A-Za-z0-9][\w.:-]*$/.test(value);

/** The text of the first heading in a rich-text value, or ''. */
function firstHeading(value: unknown): string {
  const nodes: unknown[] = [isObject(value) && isObject(value.root) ? value.root : null];
  while (nodes.length) {
    const node = nodes.shift();
    if (!isObject(node)) continue;
    if (node.type === 'heading') {
      const words: string[] = [];
      const inside: unknown[] = [node];
      while (inside.length) {
        const child = inside.shift();
        if (!isObject(child)) continue;
        if (typeof child.text === 'string') words.push(child.text);
        if (Array.isArray(child.children)) inside.unshift(...child.children);
      }
      const text = words.join('').replace(/\s+/g, ' ').trim();
      if (text) return text;
    }
    if (Array.isArray(node.children)) nodes.push(...node.children);
  }
  return '';
}

/** Every block anchor in a page's values, in page order, once each. */
export function anchorsIn(value: unknown): PageAnchor[] {
  const found = new Map<string, PageAnchor>();
  const visit = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!isObject(node)) return;
    if (typeof node.blockType === 'string') {
      // Content sections have their own anchor field; other blocks have one in Style (§26).
      const style = isObject(node.style) ? node.style : {};
      const anchor = cleanAnchor(node.anchor) || cleanAnchor(style.anchor);
      if (anchor && !found.has(anchor)) {
        const heading = Object.values(node).map(firstHeading).find(Boolean);
        found.set(anchor, { anchor, label: heading || anchor });
      }
    }
    // Into rich text too: a block embedded in text keeps its fields (and anchor) in `fields`.
    Object.values(node).forEach(visit);
  };
  visit(value);
  return [...found.values()];
}
