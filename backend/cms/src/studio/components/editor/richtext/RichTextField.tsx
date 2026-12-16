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
import { TablePlugin } from '@lexical/react/LexicalTablePlugin';
import {
  $getRoot,
  CLEAR_HISTORY_COMMAND,
  COMMAND_PRIORITY_CRITICAL,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  KEY_ESCAPE_COMMAND,
  PASTE_COMMAND,
  RootNode,
  SELECT_ALL_COMMAND,
  $getSelection,
  COPY_COMMAND,
  CUT_COMMAND,
  DELETE_CHARACTER_COMMAND,
  KEY_BACKSPACE_COMMAND,
  KEY_DELETE_COMMAND,
  type EditorState,
} from 'lexical';
import { $isHeadingNode } from '@lexical/rich-text';
import { $isTableSelection } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import { stable } from '@/studio/lib/backup';
import { $insertPlainText, wordCount } from '@/studio/lib/richtext/commands';
import { FAQ_TITLE, faqValue, sectionHeadingCount } from '@/studio/lib/richtext/document';
import { NODES, decorators } from '@/studio/lib/richtext/nodes';
import { $clearSelectedCells, $keepOneTable } from '@/studio/lib/richtext/tables';
import { registerSiteFormats } from '@/studio/lib/richtext/siteFormats';
import { registerUniqueIds } from '@/studio/lib/richtext/uniqueIds';
import { getIn } from '@/studio/lib/values';

import { Panel } from '../panel';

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
  /** Full-screen editing of this text (studio-admin.md §20); the toolbar's button. */
  fullScreen?: boolean;
  setFullScreen?: (on: boolean) => void;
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
    h1: 'mt-3 mb-2 text-xl font-bold',
    h2: 'mt-3 mb-2 text-lg font-bold',
    h3: 'mt-3 mb-2 text-base font-bold',
    h4: 'mt-2 mb-1 text-sm font-bold',
    h5: 'mt-2 mb-1 text-sm font-semibold uppercase',
    h6: 'mt-2 mb-1 text-xs font-semibold uppercase',
  },
  quote: 'my-2 border-l-4 border-teal-600 bg-teal-50/50 px-3 py-1',
  list: {
    ul: 'mb-2 ml-5 list-disc',
    ol: 'mb-2 ml-5 list-decimal',
    nested: { listitem: 'list-none' },
  },
  link: 'text-teal-700 underline decoration-teal-600/50',
  text: {
    bold: 'font-bold',
    italic: 'italic',
    underline: 'underline',
    strikethrough: 'line-through',
    underlineStrikethrough: '[text-decoration:underline_line-through]',
    code: 'rounded bg-slate-100 px-1 font-mono text-[0.9em]',
    subscript: 'align-sub text-[0.75em]',
    superscript: 'align-super text-[0.75em]',
    highlight: 'bg-yellow-200',
  },
  hr: 'my-3 border-t border-slate-300',
  table: 'my-3 w-full border-collapse text-sm',
  tableScrollableWrapper: 'my-3 overflow-x-auto',
  tableRow: '',
  tableCell: 'min-w-20 border border-slate-300 px-2 py-1 text-left align-top [&>p]:mb-0',
  tableCellHeader: 'bg-slate-100 font-semibold',
  tableSelected: 'outline outline-2 outline-teal-600',
  tableCellSelected: 'bg-teal-50',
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
  const [fullScreen, setFullScreen] = useState(false);
  // Lexical takes its own clipboard data only within one namespace: the same site (links and
  // images point at its pages and media) and the same blocks allowed. Elsewhere a paste comes
  // as HTML, through the checks every paste goes through.
  const siteId = useContext(Panel)?.siteId ?? null;
  const namespace = `studio:${siteId ?? '-'}:${(field.blocks ?? []).join(',')}:${path}`;
  return (
    <RichTextContext.Provider value={{ path, field, fullScreen, setFullScreen }}>
      <LexicalComposer
        initialConfig={{
          namespace,
          nodes: NODES,
          theme: THEME,
          editable: !field.readOnly,
          editorState: initial,
          onError: (error) => {
            throw error;
          },
        }}
      >
        {fullScreen && (
          <div
            aria-hidden
            className="fixed inset-0 z-40 bg-scrim/40"
            onClick={() => setFullScreen(false)}
          />
        )}
        <div
          role={fullScreen ? 'dialog' : undefined}
          aria-label={fullScreen ? `${field.label ?? field.name} (full screen)` : undefined}
          className={
            fullScreen
              ? 'fixed inset-6 z-50 mx-auto flex max-w-5xl flex-col rounded-lg border border-slate-300 bg-surface shadow-2xl'
              : 'rounded-md border border-slate-300 focus-within:border-teal-600'
          }
        >
          {!field.readOnly && <Toolbar />}
          <div className={fullScreen ? 'relative min-h-0 flex-1 overflow-y-auto' : 'relative'}>
            <RichTextPlugin
              contentEditable={
                <ContentEditable
                  id={id}
                  aria-describedby={describedBy || undefined}
                  aria-label={field.label ? String(field.label) : field.name}
                  className={`min-h-24 px-3 py-2 leading-relaxed text-slate-800 outline-none ${
                    fullScreen ? 'mx-auto max-w-3xl px-6 py-4 text-base' : 'text-sm'
                  }`}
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
          <WordCount />
          {!field.readOnly && <SplitOffer path={path} />}
          {!field.readOnly && <FaqOffer path={path} />}
        </div>
        <FullScreenKeys on={fullScreen} off={() => setFullScreen(false)} />
        <PlainPaste />
        <HistoryPlugin />
        <ListPlugin />
        <HorizontalRulePlugin />
        {/* Tables (studio-admin.md §23): plain cells; no merging or cell colours. */}
        <TablePlugin hasCellMerge={false} hasCellBackgroundColor={false} hasHorizontalScroll />
        <MarkdownShortcutPlugin transformers={MARKDOWN} />
        <UniqueIds />
        {field.tableOnly && <OneTable />}
        <Sync value={value} onChange={onChange} />
      </LexicalComposer>
    </RichTextContext.Provider>
  );
}

/** A pasted block or file gets an id of its own. */
function UniqueIds() {
  const [editor] = useLexicalComposerContext();
  useEffect(() => mergeRegister(registerUniqueIds(editor), registerSiteFormats(editor)), [editor]);
  return null;
}

/**
 * A table-only field (the Table block's grid) keeps exactly one table, whatever is done.
 * ⌘A selects every cell (Lexical does that when a table is all there is); pressed again it
 * stays so, rather than selecting the table itself. Delete, Backspace and Cut on selected
 * cells empty them and keep the rows and columns (Lexical would remove a fully selected table).
 */
/** Delete or Backspace on selected cells: they are emptied (see OneTable). */
const clearOnKey = (event: KeyboardEvent) => {
  if (!$isTableSelection($getSelection())) return false;
  event.preventDefault();
  return $clearSelectedCells();
};

function OneTable() {
  const [editor] = useLexicalComposerContext();
  useEffect(
    () =>
      // Critical: Lexical's own table handlers, at high, would remove the whole table first.
      mergeRegister(
        editor.registerNodeTransform(RootNode, (root) => {
          $keepOneTable(root);
        }),
        editor.registerCommand(
          SELECT_ALL_COMMAND,
          (event) => {
            if (!$isTableSelection($getSelection())) return false;
            event?.preventDefault();
            return true;
          },
          COMMAND_PRIORITY_HIGH,
        ),
        editor.registerCommand(KEY_BACKSPACE_COMMAND, clearOnKey, COMMAND_PRIORITY_CRITICAL),
        editor.registerCommand(KEY_DELETE_COMMAND, clearOnKey, COMMAND_PRIORITY_CRITICAL),
        editor.registerCommand(
          DELETE_CHARACTER_COMMAND,
          $clearSelectedCells,
          COMMAND_PRIORITY_CRITICAL,
        ),
        editor.registerCommand(
          CUT_COMMAND,
          (event) => {
            if (!$isTableSelection($getSelection())) return false;
            // Copy first, as a cut does, then empty the cells.
            editor.dispatchCommand(COPY_COMMAND, event);
            return $clearSelectedCells();
          },
          COMMAND_PRIORITY_CRITICAL,
        ),
      ),
    [editor],
  );
  return null;
}

/** The Content Section whose text this field is (its `content`), or false. */
function useInSection(path: string) {
  const panel = useContext(Panel);
  const rowPath = path.endsWith('.content') ? path.slice(0, -'.content'.length) : null;
  return (
    rowPath !== null &&
    (getIn(panel?.doc ?? {}, rowPath) as Data | undefined)?.blockType === 'contentSection'
  );
}

/** A bar under the text offering one change, with ✕ to keep the text as it is. */
function OfferBar({
  text,
  action,
  keep,
  onAction,
  onKeep,
}: {
  text: string;
  action: string;
  keep: string;
  onAction: () => void;
  onKeep: () => void;
}) {
  return (
    <div
      role="status"
      className="flex items-center gap-2 border-t border-teal-100 bg-teal-50 px-3 py-1.5 text-xs text-teal-900"
    >
      <span className="min-w-0 flex-1">{text}</span>
      <button
        type="button"
        onClick={onAction}
        className="font-semibold underline underline-offset-2 hover:text-teal-700"
      >
        {action}
      </button>
      <button
        type="button"
        aria-label={keep}
        onClick={onKeep}
        className="rounded p-0.5 hover:bg-teal-100"
      >
        <Icon name="close" width={12} height={12} />
      </button>
    </div>
  );
}

/**
 * After a paste brings a Content Section's text to two or more H2 headings: "Split into
 * sections" (studio-admin.md §30) makes each H2 its own Content Section, with Undo. Only a
 * paste offers it: texts with several H2s on purpose are left alone.
 */
function SplitOffer({ path }: { path: string }) {
  const [editor] = useLexicalComposerContext();
  const panel = useContext(Panel);
  const [count, setCount] = useState(0);
  const inSection = useInSection(path);
  useEffect(() => {
    if (!inSection) return;
    let pasted = false;
    return mergeRegister(
      editor.registerCommand(
        PASTE_COMMAND,
        () => {
          pasted = true;
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerUpdateListener(({ editorState, tags }) => {
        const headings = sectionHeadingCount(editorState.toJSON());
        if (pasted && !tags.has(EXTERNAL)) {
          pasted = false;
          setCount(headings >= 2 ? headings : 0);
        } else if (headings < 2) setCount(0);
      }),
    );
  }, [editor, inSection]);
  if (!inSection || count < 2 || !panel) return null;
  return (
    <OfferBar
      text={`This text has ${count} H2 headings.`}
      action={`Split into ${count} Content Sections`}
      keep="Keep as one section"
      onAction={() => {
        setCount(0);
        panel.lists.splitText(path);
      }}
      onKeep={() => setCount(0)}
    />
  );
}

/**
 * A Content Section that is an FAQ written as text (an "FAQ" H2, then H3 or bold questions with
 * their answers): "Make an FAQ block" (studio-admin.md §31) puts the questions in an FAQ block,
 * which the site shows as H3s with the FAQ's structured data. Undo offered; ✕ hides it until
 * the number of questions changes.
 */
function FaqOffer({ path }: { path: string }) {
  const [editor] = useLexicalComposerContext();
  const panel = useContext(Panel);
  const [questions, setQuestions] = useState(0);
  const [kept, setKept] = useState(0);
  const inSection = useInSection(path);
  useEffect(() => {
    if (!inSection) return;
    const check = (state: EditorState) => {
      // Only a text starting with an FAQ heading is read in full.
      const faqHeading = state.read(() => {
        const first = $getRoot().getFirstChild();
        return (
          $isHeadingNode(first) && first.getTag() === 'h2' && FAQ_TITLE.test(first.getTextContent())
        );
      });
      setQuestions(faqHeading ? (faqValue(state.toJSON())?.questions ?? 0) : 0);
    };
    check(editor.getEditorState());
    return editor.registerUpdateListener(({ editorState }) => check(editorState));
  }, [editor, inSection]);
  if (!inSection || questions < 2 || questions === kept || !panel) return null;
  return (
    <OfferBar
      text={`This FAQ has ${questions} questions written as text.`}
      action={`Make an FAQ block (${questions} questions)`}
      keep="Keep as text"
      onAction={() => panel.lists.faqText(path)}
      onKeep={() => setKept(questions)}
    />
  );
}

/** "312 words" under the text: long content is written to a length. */
function WordCount() {
  const [editor] = useLexicalComposerContext();
  const [words, setWords] = useState(() =>
    editor.getEditorState().read(() => wordCount($getRoot().getTextContent())),
  );
  useEffect(
    () =>
      editor.registerUpdateListener(({ editorState }) =>
        setWords(editorState.read(() => wordCount($getRoot().getTextContent()))),
      ),
    [editor],
  );
  return (
    <p className="border-t border-slate-100 px-3 py-1 text-right text-2xs text-slate-400">
      {words} {words === 1 ? 'word' : 'words'}
    </p>
  );
}

/** Escape in the text leaves full screen (the editor's own Escape ignores text fields). */
function FullScreenKeys({ on, off }: { on: boolean; off: () => void }) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    if (!on) return;
    return editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      () => {
        off();
        return true;
      },
      COMMAND_PRIORITY_HIGH,
    );
  }, [editor, on, off]);
  return null;
}

/**
 * ⌘⇧V / Ctrl+Shift+V pastes as plain text: none of the source's formatting (Word, Google Docs)
 * comes along. The paste event does not say whether Shift was down, so the key press is noted.
 */
function PlainPaste() {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    let plain = false;
    const onKey = (event: KeyboardEvent) => {
      plain = (event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'v';
    };
    let current: HTMLElement | null = null;
    const removeRoot = editor.registerRootListener((root, previous) => {
      previous?.removeEventListener('keydown', onKey, true);
      root?.addEventListener('keydown', onKey, true);
      current = root;
    });
    const removePaste = editor.registerCommand(
      PASTE_COMMAND,
      (event) => {
        if (!plain) return false;
        plain = false;
        const text =
          event instanceof ClipboardEvent ? event.clipboardData?.getData('text/plain') : null;
        if (!text) return false;
        event.preventDefault();
        editor.update(() => $insertPlainText(text));
        return true;
      },
      COMMAND_PRIORITY_HIGH,
    );
    return () => {
      removeRoot();
      removePaste();
      current?.removeEventListener('keydown', onKey, true);
    };
  }, [editor]);
  return null;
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
    // ⌘Z in the text undoes typing in it, never back past a change made elsewhere (a restore,
    // an AI edit, a move in Layers): that would write the old text over it.
    editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined);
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
