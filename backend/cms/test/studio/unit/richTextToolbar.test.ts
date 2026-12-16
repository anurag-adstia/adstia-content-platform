import {
  $createRangeSelection,
  $getRoot,
  $setSelection,
  type LexicalNode,
  type TextNode,
} from 'lexical';
import { describe, expect, it } from 'vitest';

import {
  $copyFormat,
  $pasteFormat,
  $replaceForAi,
  $textForAi,
} from '@/studio/lib/richtext/commands';
import { headlessEditor } from '@/studio/lib/richtext/serialize';
import {
  $exportText,
  $insertImported,
  $nodesFromFile,
  importKindOf,
} from '@/studio/lib/richtext/transfer';
import { getIn } from '@/studio/lib/values';

import { customLink, heading, paragraph, root, text } from '../fixtures/richText';

type Editor = ReturnType<typeof headlessEditor>;

/** An editor holding `value`, with `from`…`to` of the first text of block `at` selected. */
function editorWith(value: object, at = 0, from = 0, to?: number) {
  const editor = headlessEditor();
  editor.setEditorState(editor.parseEditorState(JSON.stringify(value)));
  select(editor, at, from, to);
  return editor;
}

function select(editor: Editor, at: number, from: number, to?: number) {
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
}

const run = <T>(editor: Editor, fn: () => T): T => {
  let result!: T;
  editor.update(
    () => {
      result = fn();
    },
    { discrete: true },
  );
  return result;
};
const at = (editor: Editor, path: string) => getIn(editor.getEditorState().toJSON(), path);

const BOLD = 1;
const ITALIC = 2;

describe('format painter', () => {
  it('copies the look at the cursor and gives it to the selected words only', () => {
    const editor = editorWith(
      root(paragraph(text('Big', BOLD | ITALIC, 'color: #077DFF;')), paragraph(text('one two'))),
      0,
      1,
      1,
    );
    const copied = run(editor, $copyFormat);
    expect(copied).toEqual({ format: BOLD | ITALIC, style: 'color: #077DFF;' });

    select(editor, 1, 4, 7);
    expect(run(editor, () => $pasteFormat(copied!))).toBe(true);
    const runs = at(editor, 'root.children.1.children') as {
      text: string;
      format: number;
      style: string;
    }[];
    expect(runs.map(({ text, format, style }) => [text, format, style])).toEqual([
      ['one ', 0, ''],
      ['two', BOLD | ITALIC, 'color: #077DFF;'],
    ]);
  });

  it('does nothing without selected words', () => {
    const editor = editorWith(root(paragraph(text('Plain'))), 0, 2, 2);
    expect(run(editor, () => $pasteFormat({ format: BOLD, style: '' }))).toBe(false);
    expect(at(editor, 'root.children.0.children.0.format')).toBe(0);
  });
});

describe('AI on the text', () => {
  it('works on the selected words and puts the answer in their place', () => {
    const editor = editorWith(root(paragraph(text('We help you save money.'))), 0, 3, 7);
    expect(run(editor, $textForAi)).toBe('help');
    run(editor, () => $replaceForAi('assist'));
    expect(at(editor, 'root.children.0.children.0.text')).toBe('We assist you save money.');
  });

  it('with only a cursor, works on its whole block and keeps the others', () => {
    const editor = editorWith(
      root(heading('h2', text('Title', BOLD)), paragraph(text('Old words here.'))),
      1,
      2,
      2,
    );
    expect(run(editor, $textForAi)).toBe('Old words here.');
    run(editor, () => $replaceForAi('New words.'));
    expect(at(editor, 'root.children.1.children.0.text')).toBe('New words.');
    expect(at(editor, 'root.children.0.children.0')).toMatchObject({ text: 'Title', format: BOLD });
  });

  it('replaces a block of several runs, taking the first run’s look', () => {
    const editor = editorWith(root(paragraph(text('Save ', BOLD), text('today'))), 0, 1, 1);
    expect(run(editor, $textForAi)).toBe('Save today');
    run(editor, () => $replaceForAi('Save now'));
    expect(at(editor, 'root.children.0.children')).toMatchObject([
      { text: 'Save now', format: BOLD },
    ]);
  });
});

describe('import and export', () => {
  it('exports headings, formats and address links as Markdown', () => {
    const editor = editorWith(
      root(
        heading('h2', text('Plans')),
        paragraph(
          text('Compare '),
          text('plans', BOLD),
          text(' at '),
          customLink('https://example.com', false, text('our site')),
        ),
      ),
    );
    expect(editor.read(() => $exportText('markdown', editor))).toBe(
      '## Plans\n\nCompare **plans** at [our site](https://example.com)',
    );
    expect(editor.read(() => $exportText('text', editor))).toBe(
      'Plans\n\nCompare plans at our site',
    );
  });

  it('reads Markdown in at the cursor: headings keep their level, links become address links', () => {
    const editor = editorWith(root(paragraph(text('Start'))), 0, 5, 5);
    run(editor, () =>
      $insertImported(
        $nodesFromFile(
          '# Title\n\nSome **bold** and a [link](https://example.com).\n\n- one\n- two\n\n###### Small',
          'markdown',
          editor,
        ),
      ),
    );
    const blocks = at(editor, 'root.children') as { type: string; tag?: string }[];
    expect(blocks.map((block) => block.tag ?? block.type)).toEqual([
      'paragraph',
      'h1',
      'paragraph',
      'ul',
      'h6',
    ]);
    const words = at(editor, 'root.children.2.children') as Record<string, unknown>[];
    expect(words.find((node) => node.type === 'link')).toMatchObject({
      fields: { linkType: 'custom', url: 'https://example.com', newTab: false },
    });
    expect(words.find((node) => node.text === 'bold')).toMatchObject({ format: BOLD });
  });

  it('keeps a link that is not an address as plain words', () => {
    const editor = editorWith(root(paragraph(text('x'))), 0, 1, 1);
    run(editor, () =>
      $insertImported($nodesFromFile('Click [here](javascript:alert(1))', 'markdown', editor)),
    );
    expect(JSON.stringify(editor.getEditorState().toJSON())).not.toContain('"type":"link"');
  });

  it('tells HTML files from the rest by their name', () => {
    expect(importKindOf('page.HTML')).toBe('html');
    expect(importKindOf('page.htm')).toBe('html');
    expect(importKindOf('notes.md')).toBe('markdown');
    expect(importKindOf('notes.txt')).toBe('markdown');
  });
});
