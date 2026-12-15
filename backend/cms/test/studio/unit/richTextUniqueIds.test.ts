import { $createHeadingNode } from '@lexical/rich-text';
import { $createTextNode, $getRoot, $parseSerializedNode } from 'lexical';
import { describe, expect, it } from 'vitest';

import { headlessEditor } from '@/studio/lib/richtext/serialize';
import { registerHeadingLevels } from '@/studio/lib/richtext/headingLevels';
import { registerSiteFormats } from '@/studio/lib/richtext/siteFormats';
import { registerUniqueIds } from '@/studio/lib/richtext/uniqueIds';
import { getIn } from '@/studio/lib/values';

import { block, paragraph, root, text } from '../fixtures/richText';

const ids = (editor: ReturnType<typeof headlessEditor>) =>
  (
    getIn(editor.getEditorState().toJSON(), 'root.children') as {
      type: string;
      fields?: { id?: string };
    }[]
  )
    .filter((node) => node.type === 'block')
    .map((node) => node.fields?.id);

describe('ids of blocks in text', () => {
  it('gives a pasted copy of a block a new id, and keeps the original', async () => {
    const editor = headlessEditor();
    registerUniqueIds(editor);
    const original = block({ id: 'b1', blockType: 'logoCarousel' });
    editor.setEditorState(
      editor.parseEditorState(JSON.stringify(root(paragraph(text('A')), original))),
    );
    // What Lexical's clipboard does on paste: the node is rebuilt from its JSON.
    editor.update(
      () => {
        $getRoot().append($parseSerializedNode(original as never));
      },
      { discrete: true },
    );
    const [first, second] = ids(editor);
    expect(first).toBe('b1');
    expect(second).toMatch(/^[0-9a-f]{24}$/);
  });

  it('leaves blocks with ids of their own alone', async () => {
    const editor = headlessEditor();
    registerUniqueIds(editor);
    editor.setEditorState(editor.parseEditorState(JSON.stringify(root(paragraph(text('A'))))));
    editor.update(
      () => {
        $getRoot().append(
          $parseSerializedNode(block({ id: 'b2', blockType: 'logoCarousel' }) as never),
        );
      },
      { discrete: true },
    );
    expect(ids(editor)).toEqual(['b2']);
  });
});

describe('pasted headings', () => {
  it('become h2 to h5: an h1 is h2, an h6 is h5', () => {
    const editor = headlessEditor();
    registerHeadingLevels(editor);
    editor.update(
      () => {
        for (const tag of ['h1', 'h3', 'h6'] as const) {
          $getRoot().append($createHeadingNode(tag).append($createTextNode(tag)));
        }
      },
      { discrete: true },
    );
    const tags = (
      getIn(editor.getEditorState().toJSON(), 'root.children') as { tag?: string }[]
    ).map((node) => node.tag);
    expect(tags).toEqual(['h2', 'h3', 'h5']);
  });
});

describe('formatting the site does not draw', () => {
  it('is taken off pasted text: letter case and paragraph indent', async () => {
    const editor = headlessEditor();
    registerSiteFormats(editor);
    editor.setEditorState(editor.parseEditorState(JSON.stringify(root(paragraph(text('A'))))));
    await new Promise<void>((resolve) =>
      editor.update(
        () => {
          const node = $createTextNode('Shout');
          node.setFormat(512 | 1); // uppercase + bold
          const paragraph = $getRoot().getFirstChild() as unknown as {
            append: (n: unknown) => void;
            setIndent: (n: number) => void;
          };
          paragraph.append(node);
          paragraph.setIndent(2);
        },
        { onUpdate: resolve },
      ),
    );
    const json = editor.getEditorState().toJSON() as unknown as {
      root: { children: { indent: number; children: { text: string; format: number }[] }[] };
    };
    const paragraphNode = json.root.children[0]!;
    expect(paragraphNode.indent).toBe(0);
    expect(paragraphNode.children.at(-1)).toMatchObject({ format: 1 });
  });
});
