'use client';

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getNodeByKey, type NodeKey } from 'lexical';

import { rowSummary } from '@/studio/lib/display';
import { textBlockIndex } from '@/studio/lib/richtext/blocks';
import type { UploadData } from '@/studio/lib/richtext/nodes';
import { referenceKey } from '@/studio/lib/references';
import { blockLabel } from '@/studio/lib/selection';
import { getIn } from '@/studio/lib/values';

import { ActionMenu } from '../lists/rows';
import { usePanel } from '../panel';
import { Thumbnail } from '../ReferenceField';
import { useRichText } from './RichTextField';
import { Icon } from '@/studio/components/shell/icons';

type Data = Record<string, unknown>;

/**
 * A block embedded in the text (studio.md §8, milestone 5): its name and first line. Clicking
 * it opens its fields; its menu moves, duplicates and deletes it.
 */
export function BlockCard({ fields }: { nodeKey: NodeKey; fields: Data }) {
  const { path } = useRichText();
  const { schema, doc, select, lists } = usePanel();
  const id = String(fields.id);
  const label = blockLabel(schema, fields.blockType);
  const summary = rowSummary(schema.blocks[String(fields.blockType)]?.fields ?? [], fields);
  const text = getIn(doc, path) as { root?: { children?: unknown[] } } | undefined;
  const index = textBlockIndex(text, id);
  const last = (text?.root?.children?.length ?? 0) - 1;
  return (
    <div
      contentEditable={false}
      className="my-2 flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 select-none"
    >
      <button
        type="button"
        onClick={() => select(`${path}#${id}`)}
        className="min-w-0 flex-1 text-left"
      >
        <span className="block text-sm font-medium text-slate-800">
          {label} <span className="ml-1 text-xs font-normal text-slate-400">block</span>
        </span>
        {summary && <span className="block truncate text-xs text-slate-500">{summary}</span>}
      </button>
      <ActionMenu
        label={label}
        up={{ run: () => lists.text.move(path, id, -1), disabled: index <= 0 && 'Already first' }}
        down={{
          run: () => lists.text.move(path, id, 1),
          disabled: index >= last && 'Already last',
        }}
        duplicate={{ run: () => lists.text.duplicate(path, id) }}
        copy={{ run: () => lists.text.copy(path, id) }}
        save={{ run: () => lists.text.saveAs(path, id) }}
        remove={{ run: () => lists.text.remove(path, id) }}
      />
    </div>
  );
}

/** An image (or file) in the text: its thumbnail and name; Remove takes it out. */
export function UploadCard({ nodeKey, data }: { nodeKey: NodeKey; data: UploadData }) {
  const [editor] = useLexicalComposerContext();
  const { references } = usePanel();
  const info = references[referenceKey(data.relationTo, data.value)];
  return (
    <div
      contentEditable={false}
      className="my-2 flex items-center gap-3 rounded-md border border-slate-200 bg-surface p-2 select-none"
    >
      {info ? <Thumbnail info={info} /> : <span className="size-10 rounded bg-slate-100" />}
      <span className="min-w-0 flex-1 truncate text-sm text-slate-700">
        {info?.label ?? `Image #${String(data.value)}`}
      </span>
      {editor.isEditable() && (
        <button
          type="button"
          onClick={() => editor.update(() => $getNodeByKey(nodeKey)?.remove())}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-red-700"
        >
          <Icon name="trash" width={14} height={14} />
          Remove
        </button>
      )}
    </div>
  );
}
