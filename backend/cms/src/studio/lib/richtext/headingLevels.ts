import { HeadingNode } from '@lexical/rich-text';
import type { LexicalEditor } from 'lexical';

/**
 * Headings in text are h2 to h5: the page's title is its one h1, and the site has no h6 style.
 * A heading pasted from Google Docs or Word as h1 becomes h2, an h6 becomes h5 (the Markdown
 * import does the same, transfer.ts). Only headings created or changed are checked (a transform).
 */
export function registerHeadingLevels(editor: LexicalEditor): () => void {
  return editor.registerNodeTransform(HeadingNode, (node) => {
    const tag = node.getTag();
    if (tag === 'h1') node.setTag('h2');
    else if (tag === 'h6') node.setTag('h5');
  });
}
