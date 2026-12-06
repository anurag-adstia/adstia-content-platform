import {
  $createRangeSelection,
  $getRoot,
  $setSelection,
  type LexicalNode,
  type TextNode,
} from 'lexical';
import { describe, expect, it } from 'vitest';

import {
  $applyLink,
  $currentBlockType,
  $isBrandBlue,
  $removeLink,
  $setBlockType,
  $toggleBrandBlue,
  BRAND_BLUE,
} from '@/studio/lib/richtext/commands';
import { headlessEditor } from '@/studio/lib/richtext/serialize';
import { getIn } from '@/studio/lib/values';

import { heading, paragraph, root, text } from '../fixtures/richText';

/** An editor holding `value`, with `from`…`to` of the first text of block `at` selected. */
function editorWith(value: object, at = 0, from = 0, to?: number) {
  const editor = headlessEditor();
  editor.setEditorState(editor.parseEditorState(JSON.stringify(value)));
  editor.update(
    () => {
      const node = (
        $getRoot().getChildAtIndex(at) as unknown as { getFirstDescendant: () => LexicalNode }
      ).getFirstDescendant() as TextNode;
      const selection = $createRangeSelection();
      selection.anchor.set(node.getKey(), from, 'text');
      selection.focus.set(node.getKey(), to ?? node.getTextContentSize(), 'text');
      $setSelection(selection);
    },
    { discrete: true },
  );
  return editor;
}

const run = <T>(editor: ReturnType<typeof headlessEditor>, fn: () => T): T => {
  let result!: T;
  editor.update(
    () => {
      result = fn();
    },
    { discrete: true },
  );
  return result;
};
const json = (editor: ReturnType<typeof headlessEditor>) => editor.getEditorState().toJSON();
const at = (editor: ReturnType<typeof headlessEditor>, path: string) => getIn(json(editor), path);

describe('text commands', () => {
  it('links the selected words, keeping the rest of the text', () => {
    const editor = editorWith(root(paragraph(text('Read our guide today'))), 0, 5, 14);
    expect(
      run(editor, () =>
        $applyLink({
          linkType: 'internal',
          doc: { relationTo: 'pages', value: 12 },
          newTab: false,
        }),
      ),
    ).toBe(true);
    const children = at(editor, 'root.children.0.children') as { type: string }[];
    expect(children.map((node) => node.type)).toEqual(['text', 'link', 'text']);
    expect(children[1]).toMatchObject({
      type: 'link',
      version: 3,
      fields: { linkType: 'internal', doc: { relationTo: 'pages', value: 12 }, newTab: false },
      children: [{ text: 'our guide' }],
    });
    // A custom link keeps no document, and an internal one no URL (as Payload writes them).
    run(editor, () => {
      const link = $getRoot().getFirstDescendant()!.getNextSibling() as LexicalNode;
      (link as unknown as { select: () => void }).select();
      $applyLink({
        linkType: 'custom',
        url: 'https://example.com',
        newTab: true,
        doc: { relationTo: 'pages', value: 12 },
      });
    });
    expect(at(editor, 'root.children.0.children.1.fields')).toEqual({
      linkType: 'custom',
      url: 'https://example.com',
      newTab: true,
    });
  });

  it('needs selected text to make a new link, and removes a link back to text', () => {
    const editor = editorWith(root(paragraph(text('Nothing selected'))), 0, 3, 3);
    expect(
      run(editor, () => $applyLink({ linkType: 'custom', url: 'https://x.dev', newTab: false })),
    ).toBe(false);
    const linked = editorWith(root(paragraph(text('Link me'))), 0, 0, 4);
    run(linked, () => $applyLink({ linkType: 'custom', url: 'https://x.dev', newTab: false }));
    run(linked, () => {
      const first = $getRoot().getFirstDescendant() as TextNode;
      first.select(1, 2);
      $removeLink();
    });
    // Plain text again: Lexical joins the two runs of the same format.
    expect(at(linked, 'root.children.0.children')).toMatchObject([
      { type: 'text', text: 'Link me' },
    ]);
  });

  it('turns brand blue on and off', () => {
    const editor = editorWith(root(paragraph(text('Make this blue'))), 0, 5, 9);
    run(editor, () => $toggleBrandBlue());
    expect(at(editor, 'root.children.0.children.1')).toMatchObject({
      text: 'this',
      style: `color: ${BRAND_BLUE};`,
    });
    expect(run(editor, () => $isBrandBlue())).toBe(true);
    run(editor, () => $toggleBrandBlue());
    expect(
      (at(editor, 'root.children.0.children') as { style: string }[]).every((node) => !node.style),
    ).toBe(true);
  });

  it('reads an existing brand-blue run as blue', () => {
    const editor = editorWith(root(paragraph(text('Blue', 1, 'color: #077DFF;'))));
    expect(run(editor, () => $isBrandBlue())).toBe(true);
  });

  it('changes and reports the block type', () => {
    const editor = editorWith(root(paragraph(text('Title')), heading('h5', text('Small'))));
    expect(run(editor, () => $currentBlockType())).toBe('paragraph');
    run(editor, () => $setBlockType('h3'));
    expect(at(editor, 'root.children.0')).toMatchObject({ type: 'heading', tag: 'h3' });
    expect(run(editor, () => $currentBlockType())).toBe('h3');
    run(editor, () => $setBlockType('quote'));
    expect(at(editor, 'root.children.0.type')).toBe('quote');
    // An h5 already in the content is reported as such.
    expect(
      run(editorWith(root(paragraph(text('a')), heading('h5', text('b'))), 1), () =>
        $currentBlockType(),
      ),
    ).toBe('h5');
  });
});
