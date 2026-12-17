import {
  BOLD_STAR,
  ITALIC_STAR,
  ORDERED_LIST,
  QUOTE,
  UNORDERED_LIST,
  type ElementTransformer,
  type Transformer,
} from '@lexical/markdown';
import { $createHeadingNode, $isHeadingNode, HeadingNode } from '@lexical/rich-text';

/**
 * Markdown shortcuts while typing (studio.md §8, milestone 5). Headings start at "## ": the
 * page's own title is its only h1, so "# " does nothing.
 */
const HEADING: ElementTransformer = {
  dependencies: [HeadingNode],
  export: (node) =>
    $isHeadingNode(node) ? `${'#'.repeat(Number(node.getTag().slice(1)))} ` : null,
  regExp: /^(#{2,4})\s/,
  replace: (parent, children, match) => {
    const heading = $createHeadingNode(`h${match[1]!.length}` as 'h2' | 'h3' | 'h4');
    heading.append(...children);
    parent.replace(heading);
    heading.select(0, 0);
  },
  type: 'element',
};

export const MARKDOWN: Transformer[] = [
  HEADING,
  QUOTE,
  UNORDERED_LIST,
  ORDERED_LIST,
  BOLD_STAR,
  ITALIC_STAR,
];
