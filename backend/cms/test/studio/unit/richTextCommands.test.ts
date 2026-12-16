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
  $clearFormatting,
  $currentAlignment,
  $currentBlockType,
  $insertPlainText,
  $isBrandBlue,
  $removeLink,
  $selectionColor,
  $setAlignment,
  $setBlockType,
  $setColor,
  $toggleBrandBlue,
  BRAND_BLUE,
  TEXT_COLORS,
  wordCount,
} from '@/studio/lib/richtext/commands';
import { headlessEditor } from '@/studio/lib/richtext/serialize';
import { getIn } from '@/studio/lib/values';

import { heading, list, listItem, paragraph, root, text } from '../fixtures/richText';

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

describe('text tools (studio-admin.md §20)', () => {
  it('colours the selected words from the palette, and takes the colour off', () => {
    const editor = editorWith(root(paragraph(text('Make this green'))), 0, 10, 15);
    const green = TEXT_COLORS.find((color) => color.label === 'Green')!.value;
    run(editor, () => $setColor(green));
    expect(at(editor, 'root.children.0.children.1')).toMatchObject({
      text: 'green',
      style: `color: ${green};`,
    });
    expect(run(editor, () => $selectionColor())).toBe(green);
    run(editor, () => $setColor(null));
    expect(run(editor, () => $selectionColor())).toBe('');
  });

  it('palette colours are distinct hex values, brand blue among them', () => {
    expect(TEXT_COLORS.some((color) => color.value === BRAND_BLUE)).toBe(true);
    const values = TEXT_COLORS.map((color) => color.value);
    expect(new Set(values).size).toBe(values.length);
    for (const value of values) expect(value).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('clears formatting of the selected words only', () => {
    // bold + italic + strikethrough (1 + 2 + 4), in brand blue
    const editor = editorWith(
      root(paragraph(text('Very loud words', 7, `color: ${BRAND_BLUE};`))),
      0,
      5,
      9,
    );
    run(editor, () => $clearFormatting());
    expect(at(editor, 'root.children.0.children')).toMatchObject([
      { text: 'Very ', format: 7 },
      { text: 'loud', format: 0, style: '' },
      { text: ' words', format: 7 },
    ]);
  });

  it('pastes plain text without formatting, keeping line breaks', () => {
    const editor = editorWith(root(paragraph(text('Start ', 1))), 0, 6, 6);
    run(editor, () => $insertPlainText('one\r\ntwo'));
    const children = at(editor, 'root.children.0.children') as { type: string; format?: number }[];
    expect(children.map((node) => node.type)).toEqual(['text', 'text', 'linebreak', 'text']);
    expect(children.filter((node) => node.type === 'text').slice(1)).toMatchObject([
      { format: 0 },
      { format: 0 },
    ]);
  });

  it('counts words', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount('  How much does SR-22 cost?  $15 to $35 — fees. ')).toBe(9);
  });
});

describe('alignment (studio-admin.md §21)', () => {
  it('aligns the block at the cursor and reads it back; left is stored as no format', () => {
    const editor = editorWith(root(paragraph(text('One')), heading('h2', text('Two'))), 1, 1, 1);
    expect(run(editor, () => $currentAlignment())).toBe('left');
    run(editor, () => $setAlignment('center'));
    expect(at(editor, 'root.children.1.format')).toBe('center');
    expect(at(editor, 'root.children.0.format')).toBe('');
    expect(run(editor, () => $currentAlignment())).toBe('center');
    run(editor, () => $setAlignment('left'));
    expect(at(editor, 'root.children.1.format')).toBe('');
  });

  it('aligns every block the selection spans, list items one by one', () => {
    const editor = editorWith(
      root(
        paragraph(text('One')),
        list('bullet', listItem(1, text('Two')), listItem(2, text('Three'))),
      ),
    );
    run(editor, () => {
      const first = $getRoot().getFirstDescendant() as TextNode;
      const last = $getRoot().getLastDescendant() as TextNode;
      const selection = $createRangeSelection();
      selection.anchor.set(first.getKey(), 0, 'text');
      selection.focus.set(last.getKey(), 2, 'text');
      $setSelection(selection);
      $setAlignment('justify');
    });
    expect(at(editor, 'root.children.0.format')).toBe('justify');
    expect(at(editor, 'root.children.1.children.0.format')).toBe('justify');
    expect(at(editor, 'root.children.1.children.1.format')).toBe('justify');
    // The list itself is not a block of text: it keeps its format.
    expect(at(editor, 'root.children.1.format')).toBe('');
  });

  it('reads right and end as right', () => {
    const value = root(paragraph(text('One')));
    (value.root.children[0] as Record<string, unknown>).format = 'end';
    expect(run(editorWith(value), () => $currentAlignment())).toBe('right');
  });
});
