import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  $isQuoteNode,
} from '@lexical/rich-text';
import {
  $getSelectionStyleValueForProperty,
  $patchStyleText,
  $setBlocksType,
} from '@lexical/selection';
import { $isListNode, ListNode } from '@lexical/list';
import { $findMatchingParent, $getNearestNodeOfType } from '@lexical/utils';
import {
  $createParagraphNode,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isRootOrShadowRoot,
  $isTextNode,
  type ElementNode,
  type LexicalNode,
} from 'lexical';

import { PALETTE } from '../palette';

import { $createLinkNode, $isLinkNode, type LinkFields, type LinkNode } from './nodes';

/**
 * What the text editor's toolbar does (studio.md §8, milestone 5), as Lexical updates. Call
 * them inside `editor.update`.
 */

/** The brand blue the content already uses for highlighted text (651 of 653 coloured runs). */
export const BRAND_BLUE = '#077DFF';

export type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
export type BlockType = 'paragraph' | HeadingLevel | 'quote' | 'bullet' | 'number';

/** The top-level node the selection starts in. */
function $topOfSelection(): LexicalNode | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const anchor = selection.anchor.getNode();
  return anchor.getKey() === 'root'
    ? anchor
    : $findMatchingParent(anchor, (node) => {
        const parent = node.getParent();
        return parent !== null && $isRootOrShadowRoot(parent);
      });
}

/** What kind of block the selection is in, for the toolbar's select. */
export function $currentBlockType(): BlockType | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const list = $getNearestNodeOfType(selection.anchor.getNode(), ListNode);
  if (list) {
    // The innermost list decides (a numbered list inside a bulleted one is "number").
    return list.getListType() === 'number' ? 'number' : 'bullet';
  }
  const top = $topOfSelection();
  if ($isHeadingNode(top)) return top.getTag();
  if ($isQuoteNode(top)) return 'quote';
  return 'paragraph';
}

/** Turns the selected blocks into paragraphs, headings or a quote (lists have commands). */
export function $setBlockType(type: Exclude<BlockType, 'bullet' | 'number'>) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  $setBlocksType(selection, () =>
    type === 'paragraph'
      ? $createParagraphNode()
      : type === 'quote'
        ? $createQuoteNode()
        : $createHeadingNode(type),
  );
}

/** Whether all the selected text is brand blue. */
export function $isBrandBlue(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return false;
  return $getSelectionStyleValueForProperty(selection, 'color', '').toUpperCase() === BRAND_BLUE;
}

/** Brand blue on, or (when it is already all blue) off again. */
export function $toggleBrandBlue() {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  $patchStyleText(selection, { color: $isBrandBlue() ? null : BRAND_BLUE });
}

/** The link the selection is in (both ends in the same link), or null. */
export function $selectedLink(): LinkNode | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const anchor = $findMatchingParent(selection.anchor.getNode(), $isLinkNode);
  const focus = $findMatchingParent(selection.focus.getNode(), $isLinkNode);
  return anchor && focus && anchor.is(focus) ? (anchor as LinkNode) : null;
}

/**
 * Makes the selected text a link with `fields`, or changes the link it is in. Returns false
 * when nothing is selected to link.
 */
export function $applyLink(fields: LinkFields): boolean {
  const existing = $selectedLink();
  if (existing) {
    existing.setFields(fields);
    return true;
  }
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || selection.isCollapsed()) return false;

  let current: LinkNode | null = null;
  for (const node of selection.extract()) {
    // Links inside the selection take the new target, as one link.
    const parent = node.getParent();
    if ($isLinkNode(parent)) {
      parent.setFields(fields);
      current = parent;
      continue;
    }
    if ($isLinkNode(node) || ($isElementNode(node) && !node.isInline())) {
      current = null;
      continue;
    }
    if (current && node.getPreviousSibling()?.is(current)) {
      current.append(node);
    } else if (node.isInline()) {
      current = $createLinkNode(fields);
      node.insertBefore(current);
      current.append(node);
    }
  }
  return true;
}

/** The link the selection is in becomes plain text again. */
export function $removeLink() {
  const link = $selectedLink();
  if (!link) return;
  for (const child of link.getChildren()) link.insertBefore(child);
  link.remove();
}

/** Whether a list is in the selection, for the list buttons' state. */
export const $inList = () => {
  const selection = $getSelection();
  return (
    $isRangeSelection(selection) &&
    $isListNode($getNearestNodeOfType(selection.anchor.getNode(), ListNode))
  );
};

/**
 * Text colours editors may use (studio-admin.md §20): the site's own colour tokens, readable on
 * white. Presets only, as agreed for styling. Brand blue first: the content uses it most.
 */
/**
 * Text colours outside the brand palette's scales (palette.ts) that the menu has always
 * offered and the content uses; the palette's own shades come first in the menu.
 */
export const MORE_TEXT_COLORS = [
  { label: 'Dark blue', value: '#0660C4' },
  { label: 'Green', value: '#0D944B' },
  { label: 'Red', value: '#C01818' },
] as const;

/** Every colour the text colour menu offers, once each (palette shades, then the rest). */
export const TEXT_COLORS: { label: string; value: string }[] = [
  ...PALETTE.flatMap((scale) => scale.colors),
  ...MORE_TEXT_COLORS,
].filter((color, index, all) => all.findIndex((other) => other.value === color.value) === index);

/** The colour of all the selected text (upper case), '' when it has none, null when mixed. */
export function $selectionColor(): string | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return '';
  const color = $getSelectionStyleValueForProperty(selection, 'color', '');
  return color === '' ? '' : color.trim().toUpperCase() || null;
}

/** Colours the selected text, or (null) takes its colour off. */
export function $setColor(color: string | null) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  $patchStyleText(selection, { color });
}

/**
 * Text sizes editors may use: relative to the text around, so they suit any block. Presets
 * only (the website draws these values and no others); Normal is no size at all.
 */
export const TEXT_SIZES = [
  { label: 'Small', value: '0.875em' },
  { label: 'Large', value: '1.25em' },
] as const;

/** The size of all the selected text, '' when it has none, null when mixed. */
export function $selectionSize(): string | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return '';
  const size = $getSelectionStyleValueForProperty(selection, 'font-size', '');
  return size === '' ? '' : size.trim() || null;
}

/** Sizes the selected text, or (null) takes its size off. */
export function $setSize(size: string | null) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  $patchStyleText(selection, { 'font-size': size });
}

/**
 * Clear formatting: the selected text loses bold, italic, colour and the rest (links and the
 * paragraph's type stay). With nothing selected, what is typed next starts plain.
 */
export function $clearFormatting() {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  if (selection.isCollapsed()) {
    selection.format = 0;
    selection.style = '';
    return;
  }
  for (const node of selection.extract()) {
    if ($isTextNode(node)) {
      node.setFormat(0);
      node.setStyle('');
    }
  }
}

/** Puts `text` at the cursor as plain text (Paste as plain text): no formatting comes along. */
export function $insertPlainText(text: string) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  selection.format = 0;
  selection.style = '';
  selection.insertRawText(text.replace(/\r\n?/g, '\n'));
}

/** A text's look, as the format painter carries it: the formats (bold...) and the style. */
export interface CopiedFormat {
  format: number;
  style: string;
}

/** The look of the text at the start of the selection (the format painter picks it up). */
export function $copyFormat(): CopiedFormat | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  if (selection.isCollapsed()) {
    const node = selection.anchor.getNode();
    if ($isTextNode(node)) return { format: node.getFormat(), style: node.getStyle() };
    return { format: selection.format, style: selection.style };
  }
  const first = selection.getNodes().find($isTextNode);
  return first ? { format: first.getFormat(), style: first.getStyle() } : null;
}

/**
 * The selected text takes the look `copied` (the format painter puts it down): its own
 * formats and style go, as in Word. Links and the block's type stay. False when nothing is
 * selected.
 */
export function $pasteFormat(copied: CopiedFormat): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || selection.isCollapsed()) return false;
  for (const node of selection.extract()) {
    if ($isTextNode(node)) {
      node.setFormat(copied.format);
      node.setStyle(copied.style);
    }
  }
  return true;
}

/**
 * What AI works on: the selected text, or with nothing selected the whole block the cursor
 * is in (its paragraph, heading or list item).
 */
export function $textForAi(): string {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return '';
  if (!selection.isCollapsed()) return selection.getTextContent();
  return $blockOfCursor()?.getTextContent() ?? '';
}

/** The block (paragraph, heading, list item, table cell's paragraph) the cursor is in. */
function $blockOfCursor(): ElementNode | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const block = $findMatchingParent(
    selection.anchor.getNode(),
    (node) => $isElementNode(node) && !node.isInline() && !$isRootOrShadowRoot(node),
  );
  return block as ElementNode | null;
}

/**
 * Puts AI's answer in place of what `$textForAi` gave: the selection, or the cursor's whole
 * block. The words take the look of the text they replace (its first run).
 */
export function $replaceForAi(text: string) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const words = text.replace(/\r\n?/g, '\n');
  if (!selection.isCollapsed()) return selection.insertRawText(words);
  const block = $blockOfCursor();
  if (!block) return;
  const first = block.getFirstDescendant();
  const look = $isTextNode(first) ? { format: first.getFormat(), style: first.getStyle() } : null;
  block.select(0, block.getChildrenSize());
  const all = $getSelection();
  if (!$isRangeSelection(all)) return;
  all.insertRawText(words);
  if (!look) return;
  for (const node of block.getAllTextNodes()) {
    node.setFormat(look.format);
    node.setStyle(look.style);
  }
}

/** How many words a text has (the field's footer). */
export function wordCount(text: string): number {
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** Text alignment (studio-admin.md §21). Left is the default and is stored as no format. */
export type Alignment = 'left' | 'center' | 'right' | 'justify';

export const ALIGNMENTS: { value: Alignment; label: string; keys: string }[] = [
  { value: 'left', label: 'Align left', keys: '⌘⇧L' },
  { value: 'center', label: 'Align centre', keys: '⌘⇧E' },
  { value: 'right', label: 'Align right', keys: '⌘⇧R' },
  { value: 'justify', label: 'Justify', keys: '⌘⇧J' },
];

const $isBlock = (node: LexicalNode): node is ElementNode =>
  $isElementNode(node) && !node.isInline() && !$isRootOrShadowRoot(node);

/** The paragraph, heading, list item or quote a node sits in. */
const $blockOf = (node: LexicalNode): ElementNode | null =>
  $findMatchingParent(node, $isBlock) as ElementNode | null;

const alignmentOf = (format: string): Alignment =>
  format === 'center' || format === 'justify'
    ? format
    : format === 'right' || format === 'end'
      ? 'right'
      : 'left';

/** The alignment where the cursor is, or null without a text selection. */
export function $currentAlignment(): Alignment | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;
  const block = $blockOf(selection.anchor.getNode());
  return block ? alignmentOf(block.getFormatType()) : 'left';
}

/** Aligns every block the selection touches. */
export function $setAlignment(alignment: Alignment) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const blocks = new Map<string, ElementNode>();
  for (const node of [selection.anchor.getNode(), ...selection.getNodes()]) {
    // A list is selected along with its items: align the items, not the list.
    if ($isElementNode(node) && node.getChildren().some($isBlock)) continue;
    const block = $blockOf(node);
    if (block) blocks.set(block.getKey(), block);
  }
  for (const block of blocks.values()) block.setFormat(alignment === 'left' ? '' : alignment);
}
