import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { mergeRegister } from '@lexical/utils';
import { ParagraphNode, TextNode, type ElementNode, type LexicalEditor } from 'lexical';

/**
 * Formatting the studio has no tool for and the website does not draw: Lexical keeps it from
 * pasted HTML (a heading in capitals by CSS, an indented paragraph), so the text would look one
 * way here and another on the site. It is taken off as it arrives (transforms run only for
 * nodes created or changed): lowercase, uppercase and capitalize (format bits 256, 512, 1024)
 * and the indent of paragraphs, headings and quotes. A list item's indent is its nesting depth,
 * which the site draws from the structure: left alone.
 */
const CASE_BITS = 256 | 512 | 1024;

export function registerSiteFormats(editor: LexicalEditor): () => void {
  const noIndent = (node: ElementNode) => {
    if (node.getIndent() !== 0) node.setIndent(0);
  };
  return mergeRegister(
    editor.registerNodeTransform(TextNode, (node) => {
      const format = node.getFormat();
      if (format & CASE_BITS) node.setFormat(format & ~CASE_BITS);
    }),
    editor.registerNodeTransform(ParagraphNode, noIndent),
    editor.registerNodeTransform(HeadingNode, noIndent),
    editor.registerNodeTransform(QuoteNode, noIndent),
  );
}
