import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html';
import {
  $convertToMarkdownString,
  $generateNodesFromMarkdownString,
  BOLD_ITALIC_STAR,
  BOLD_STAR,
  BOLD_UNDERSCORE,
  INLINE_CODE,
  ITALIC_STAR,
  ITALIC_UNDERSCORE,
  ORDERED_LIST,
  QUOTE,
  STRIKETHROUGH,
  UNORDERED_LIST,
  type ElementTransformer,
  type TextMatchTransformer,
  type Transformer,
} from '@lexical/markdown';
import { $createHeadingNode, $isHeadingNode, HeadingNode } from '@lexical/rich-text';
import { $findMatchingParent } from '@lexical/utils';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isDecoratorNode,
  $isElementNode,
  $isRangeSelection,
  $isRootOrShadowRoot,
  type LexicalEditor,
  type LexicalNode,
  type ParagraphNode,
} from 'lexical';

import { $createLinkNode, $isLinkNode, LinkNode } from './nodes';

/**
 * The toolbar's Import and Export (studio-admin.md §20): the text as a Markdown, HTML or
 * plain-text file, and such a file read in at the cursor. Blocks and images inside the text
 * are studio-only and are left out of an export.
 */

/** Headings in a file: "#" is the page's title, so it comes in as h2; h5 and h6 as h4. */
const FILE_HEADING: ElementTransformer = {
  dependencies: [HeadingNode],
  export: (node, exportChildren) =>
    $isHeadingNode(node)
      ? `${'#'.repeat(Number(node.getTag().slice(1)))} ${exportChildren(node)}`
      : null,
  regExp: /^(#{1,6})\s/,
  replace: (parent, children, match) => {
    const level = Math.min(4, Math.max(2, match[1]!.length));
    const heading = $createHeadingNode(`h${level}` as 'h2' | 'h3' | 'h4');
    heading.append(...children);
    parent.replace(heading);
  },
  type: 'element',
};

/** [words](address): a link to an address. A page link is exported as its words only. */
const FILE_LINK: TextMatchTransformer = {
  dependencies: [LinkNode],
  export: (node, exportChildren) => {
    if (!$isLinkNode(node)) return null;
    const fields = node.getFields();
    const words = exportChildren(node);
    return fields.linkType === 'custom' && fields.url ? `[${words}](${fields.url})` : words;
  },
  importRegExp: /\[([^[\]]+)\]\(([^()\s]+)\)/,
  regExp: /\[([^[\]]+)\]\(([^()\s]+)\)$/,
  replace: (textNode, match) => {
    const url = match[2]!;
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(url)) return;
    const link = $createLinkNode({ linkType: 'custom', url, newTab: false });
    const words = $createTextNode(match[1]!);
    words.setFormat(textNode.getFormat());
    link.append(words);
    textNode.replace(link);
    return words;
  },
  trigger: ')',
  type: 'text-match',
};

export const FILE_MARKDOWN: Transformer[] = [
  FILE_HEADING,
  QUOTE,
  UNORDERED_LIST,
  ORDERED_LIST,
  INLINE_CODE,
  BOLD_ITALIC_STAR,
  BOLD_STAR,
  BOLD_UNDERSCORE,
  ITALIC_STAR,
  ITALIC_UNDERSCORE,
  STRIKETHROUGH,
  FILE_LINK,
];

export type ExportKind = 'markdown' | 'html' | 'text';

export const EXPORTS: { kind: ExportKind; label: string; extension: string; type: string }[] = [
  { kind: 'markdown', label: 'Markdown (.md)', extension: 'md', type: 'text/markdown' },
  { kind: 'html', label: 'Web page (.html)', extension: 'html', type: 'text/html' },
  { kind: 'text', label: 'Plain text (.txt)', extension: 'txt', type: 'text/plain' },
];

/** The file types Import reads. */
export const IMPORT_ACCEPT = '.md,.markdown,.txt,.html,.htm,text/markdown,text/plain,text/html';

/** The whole text as a file's contents (inside `editor.read`, or with the editor given). */
export function $exportText(kind: ExportKind, editor: LexicalEditor): string {
  if (kind === 'markdown') return $convertToMarkdownString(FILE_MARKDOWN);
  if (kind === 'html') return $generateHtmlFromNodes(editor, null);
  return $getRoot().getTextContent();
}

export type ImportKind = 'markdown' | 'html';

/** What a file is, from its name: .html/.htm is HTML; .md, .txt and the rest Markdown. */
export const importKindOf = (name: string): ImportKind =>
  /\.html?$/i.test(name) ? 'html' : 'markdown';

/** The nodes a file's contents make (Markdown, or HTML parsed in the browser). */
export function $nodesFromFile(contents: string, kind: ImportKind, editor: LexicalEditor) {
  if (kind === 'html') {
    const dom = new DOMParser().parseFromString(contents, 'text/html');
    return $generateNodesFromDOM(editor, dom);
  }
  return $generateNodesFromMarkdownString(contents.replace(/\r\n?/g, '\n'), FILE_MARKDOWN);
}

/**
 * Puts a file's blocks after the block the cursor is in (in its place when that is empty), or
 * at the end when the text was never focused. Loose words are put in paragraphs.
 */
export function $insertImported(nodes: LexicalNode[]) {
  const blocks: LexicalNode[] = [];
  let loose: ParagraphNode | null = null;
  for (const node of nodes) {
    if (($isElementNode(node) || $isDecoratorNode(node)) && !node.isInline()) {
      blocks.push(node);
      loose = null;
    } else {
      if (!loose) blocks.push((loose = $createParagraphNode()));
      loose.append(node);
    }
  }
  if (blocks.length === 0) return;

  const selection = $getSelection();
  const here = $isRangeSelection(selection)
    ? $findMatchingParent(selection.anchor.getNode(), (node) => {
        const parent = node.getParent();
        return parent !== null && $isRootOrShadowRoot(parent);
      })
    : null;
  if (!here) {
    $getRoot().append(...blocks);
  } else {
    let after = here;
    for (const block of blocks) after = after.insertAfter(block);
    if ($isElementNode(here) && here.getTextContent().trim() === '' && !$isDecoratorNode(here)) {
      here.remove();
    }
  }
  const last = blocks.at(-1)!;
  if ($isElementNode(last)) last.selectEnd();
}
