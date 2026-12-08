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
  type LexicalNode,
} from 'lexical';

import { $createLinkNode, $isLinkNode, type LinkFields, type LinkNode } from './nodes';

/**
 * What the text editor's toolbar does (studio.md §8, milestone 5), as Lexical updates. Call
 * them inside `editor.update`.
 */

/** The brand blue the content already uses for highlighted text (651 of 653 coloured runs). */
export const BRAND_BLUE = '#077DFF';

export type BlockType = 'paragraph' | 'h2' | 'h3' | 'h4' | 'h5' | 'quote' | 'bullet' | 'number';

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
  if ($isHeadingNode(top)) {
    const tag = top.getTag();
    return tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' ? tag : 'h2';
  }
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
export const TEXT_COLORS = [
  { label: 'Brand blue', value: BRAND_BLUE },
  { label: 'Navy', value: '#09306A' },
  { label: 'Dark blue', value: '#0660C4' },
  { label: 'Green', value: '#0D944B' },
  { label: 'Dark green', value: '#044120' },
  { label: 'Grey', value: '#4F4F4F' },
  { label: 'Red', value: '#C01818' },
] as const;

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

/** How many words a text has (the field's footer). */
export function wordCount(text: string): number {
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}
