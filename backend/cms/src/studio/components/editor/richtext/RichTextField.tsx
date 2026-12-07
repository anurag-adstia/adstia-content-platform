'use client';

import type { StudioField } from '@adstia/sdk';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { HorizontalRulePlugin } from '@lexical/react/LexicalHorizontalRulePlugin';
import { MarkdownShortcutPlugin } from '@lexical/react/LexicalMarkdownShortcutPlugin';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { createContext, useContext, useEffect, useRef } from 'react';

import { stable } from '@/studio/lib/backup';
import { NODES, decorators } from '@/studio/lib/richtext/nodes';

import { BlockCard, UploadCard } from './cards';
import { MARKDOWN } from './markdown';
import { Toolbar } from './Toolbar';

type Data = Record<string, unknown>;

/** Set when the studio itself replaces the text (a block moved from Layers, Undo): not an edit. */
const EXTERNAL = 'studio-external';

/** What the cards inside the text need: where the text is, and what it allows. */
export interface RichTextContextValue {
  /** The rich-text field's Payload path ("content", "sections.1.paragraph"). */
  path: string;
  field: StudioField;
}

export const RichTextContext = createContext<RichTextContextValue | null>(null);

export function useRichText() {
  const context = useContext(RichTextContext);
  if (!context) throw new Error('A text card outside a text field');
  return context;
}

// How blocks and images show in the text. Their components read the field from context.
decorators.block = (node) => <BlockCard nodeKey={node.getKey()} fields={node.getFields()} />;
decorators.upload = (node) => <UploadCard nodeKey={node.getKey()} data={node.getData()} />;

const THEME = {
  paragraph: 'mb-2',
  heading: {
    h2: 'mt-3 mb-2 text-lg font-bold',
    h3: 'mt-3 mb-2 text-base font-bold',
    h4: 'mt-2 mb-1 text-sm font-bold',
    h5: 'mt-2 mb-1 text-sm font-semibold uppercase',
  },
  quote: 'my-2 border-l-4 border-teal-600 bg-teal-50/50 px-3 py-1',
  list: {
    ul: 'mb-2 ml-5 list-disc',
    ol: 'mb-2 ml-5 list-decimal',
    nested: { listitem: 'list-none' },
  },
  link: 'text-teal-700 underline decoration-teal-600/50',
  text: { bold: 'font-bold', italic: 'italic', underline: 'underline' },
  hr: 'my-3 border-t border-slate-300',
};

/**
 * A rich-text field (studio.md §8, milestone 5): Lexical with Payload's nodes. It writes the
 * field only after an edit; loading, focusing and selecting never do. A value changed from
 * outside (a block moved from Layers, Undo) is loaded again.
 */
export function RichTextField({
  field,
  path,
  value,
  onChange,
  describedBy,
  id,
}: {
  field: StudioField;
  path: string;
  value: unknown;
  onChange: (value: Data) => void;
  describedBy?: string;
  id: string;
}) {
  const initial = isRichText(value) ? JSON.stringify(value) : undefined;
  return (
    <RichTextContext.Provider value={{ path, field }}>
      <LexicalComposer
        initialConfig={{
          namespace: `studio:${path}`,
          nodes: NODES,
          theme: THEME,
          editable: !field.readOnly,
          editorState: initial,
          onError: (error) => {
            throw error;
          },
        }}
      >
        <div className="rounded-md border border-slate-300 focus-within:border-teal-600">
          {!field.readOnly && <Toolbar />}
          <div className="relative">
            <RichTextPlugin
              contentEditable={
                <ContentEditable
                  id={id}
                  aria-describedby={describedBy || undefined}
                  aria-label={field.label ? String(field.label) : field.name}
                  className="min-h-24 px-3 py-2 text-sm leading-relaxed text-slate-800 outline-none"
                />
              }
              placeholder={
                <p className="pointer-events-none absolute top-2 left-3 text-sm text-slate-400">
                  Write here…
                </p>
              }
              ErrorBoundary={LexicalErrorBoundary}
            />
          </div>
        </div>
        <HistoryPlugin />
        <ListPlugin />
        <HorizontalRulePlugin />
        <MarkdownShortcutPlugin transformers={MARKDOWN} />
        <Sync value={value} onChange={onChange} />
      </LexicalComposer>
    </RichTextContext.Provider>
  );
}

const isRichText = (value: unknown): value is Data =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Data).root === 'object' &&
  (value as Data).root !== null;

/** An empty document: no text, nothing in it (what an empty field opens as). */
const isEmptyDoc = (json: Data) => {
  const children = ((json.root as Data | undefined)?.children ?? []) as Data[];
  if (children.length === 0) return true;
  const [only] = children;
  return (
    children.length === 1 &&
    only!.type === 'paragraph' &&
    ((only!.children as unknown[] | undefined) ?? []).length === 0
  );
};

/** The editor's content is what the field already holds (a missing value is an empty one). */
const sameContent = (json: Data, held: unknown) =>
  isRichText(held) ? stable(json) === stable(held) : isEmptyDoc(json);

/** Edits out to the form; values from elsewhere in. */
function Sync({ value, onChange }: { value: unknown; onChange: (value: Data) => void }) {
  const [editor] = useLexicalComposerContext();
  const written = useRef<unknown>(value);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(
    () =>
      editor.registerUpdateListener(({ editorState, dirtyElements, dirtyLeaves, tags }) => {
        // Selection moves change nothing; the studio's own replacements are not edits.
        if (tags.has(EXTERNAL) || (dirtyElements.size === 0 && dirtyLeaves.size === 0)) return;
        const json = editorState.toJSON() as unknown as Data;
        // Lexical marks nodes dirty while it sets up (plugins register): the same content is not
        // an edit, or opening a page would save it.
        if (sameContent(json, written.current)) return;
        written.current = json;
        onChangeRef.current(json);
      }),
    [editor],
  );

  useEffect(() => {
    if (value === written.current) return;
    written.current = value;
    const state = isRichText(value)
      ? editor.parseEditorState(JSON.stringify(value))
      : editor.parseEditorState(EMPTY);
    editor.setEditorState(state, { tag: EXTERNAL });
  }, [editor, value]);

  return null;
}

const EMPTY = JSON.stringify({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: null,
    children: [
      {
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: null,
        textStyle: '',
        textFormat: 0,
        children: [],
      },
    ],
  },
});
