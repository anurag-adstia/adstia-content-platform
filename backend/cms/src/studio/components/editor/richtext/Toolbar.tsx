'use client';

import {
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  REMOVE_LIST_COMMAND,
} from '@lexical/list';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { INSERT_HORIZONTAL_RULE_COMMAND } from '@lexical/react/LexicalHorizontalRuleNode';
import {
  $getRoot,
  $getSelection,
  $insertNodes,
  $isRangeSelection,
  $setSelection,
  COMMAND_PRIORITY_NORMAL,
  FORMAT_TEXT_COMMAND,
  KEY_MODIFIER_COMMAND,
  type BaseSelection,
  type LexicalNode,
} from 'lexical';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { newId, newRow } from '@/studio/lib/lists';
import {
  $applyLink,
  $currentBlockType,
  $isBrandBlue,
  $removeLink,
  $selectedLink,
  $setBlockType,
  $toggleBrandBlue,
  BRAND_BLUE,
  type BlockType,
} from '@/studio/lib/richtext/commands';
import { $createBlockNode, $createUploadNode, type LinkFields } from '@/studio/lib/richtext/nodes';
import { referenceKey } from '@/studio/lib/references';
import { fieldLabel } from '@/studio/lib/selection';

import { usePanel } from '../panel';
import { DocumentPicker } from '../ReferenceField';
import { useRichText } from './RichTextField';

interface State {
  block: BlockType | null;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  blue: boolean;
  link: LinkFields | null;
}

const BLOCK_TYPES: { value: Exclude<BlockType, 'bullet' | 'number'>; label: string }[] = [
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'h2', label: 'Heading 2' },
  { value: 'h3', label: 'Heading 3' },
  { value: 'h4', label: 'Heading 4' },
  { value: 'quote', label: 'Quote' },
];

/** The text's toolbar (studio.md §8, milestone 5). */
export function Toolbar() {
  const [editor] = useLexicalComposerContext();
  const { path, field } = useRichText();
  const { schema, pickBlock, select, references } = usePanel();
  const [state, setState] = useState<State>({
    block: null,
    bold: false,
    italic: false,
    underline: false,
    blue: false,
    link: null,
  });
  const [open, setOpen] = useState<'link' | 'image' | null>(null);
  // A ref, not state: the picker's callback is made before a state update would land.
  const saved = useRef<BaseSelection | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(
    () =>
      editor.registerUpdateListener(({ editorState }) =>
        editorState.read(() => {
          const selection = $getSelection();
          if (!$isRangeSelection(selection)) return;
          setState({
            block: $currentBlockType(),
            bold: selection.hasFormat('bold'),
            italic: selection.hasFormat('italic'),
            underline: selection.hasFormat('underline'),
            blue: $isBrandBlue(),
            link: $selectedLink()?.getFields() ?? null,
          });
        }),
      ),
    [editor],
  );

  /** Keep the selection: the form or picker takes the focus away from the text. */
  const remember = () => {
    saved.current = editor.getEditorState().read(() => $getSelection()?.clone() ?? null);
  };
  const atSaved = (fn: () => void) =>
    editor.update(
      () => {
        if (saved.current) $setSelection(saved.current.clone());
        fn();
      },
      { discrete: true },
    );

  const openLink = () => {
    remember();
    setMessage(null);
    setOpen('link');
  };
  // ⌘K / Ctrl+K: link.
  useEffect(
    () =>
      editor.registerCommand(
        KEY_MODIFIER_COMMAND,
        (event) => {
          if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return false;
          event.preventDefault();
          openLink();
          return true;
        },
        COMMAND_PRIORITY_NORMAL,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- openLink reads the editor only
    [editor],
  );

  const applyLink = (fields: LinkFields) => {
    let applied = false;
    atSaved(() => {
      applied = $applyLink(fields);
    });
    if (!applied) return setMessage('Select the words to link first.');
    setOpen(null);
    editor.focus();
  };

  const insertBlock = () => {
    remember();
    pickBlock(
      { path, label: `${fieldLabel(field)} (at the cursor)`, blocks: field.blocks ?? [] },
      (blockType) => {
        const fields = newRow(
          schema,
          { type: 'blocks', name: field.name, blocks: field.blocks },
          blockType,
        );
        atSaved(() => insertAtCursor($createBlockNode(fields)));
        // The new block's fields open, as when a block is added to a list.
        select(`${path}#${String(fields.id)}`);
      },
    );
  };

  const insertImage = (id: number | string) => {
    atSaved(() =>
      insertAtCursor(
        $createUploadNode({ id: newId(), fields: null, relationTo: 'media', value: id }),
      ),
    );
    setOpen(null);
  };

  const setBlock = (value: string) =>
    editor.update(() => $setBlockType(value as Exclude<BlockType, 'bullet' | 'number'>));
  const toggleList = (type: 'bullet' | 'number') =>
    editor.dispatchCommand(
      state.block === type
        ? REMOVE_LIST_COMMAND
        : type === 'bullet'
          ? INSERT_UNORDERED_LIST_COMMAND
          : INSERT_ORDERED_LIST_COMMAND,
      undefined,
    );

  const linkTarget = state.link
    ? state.link.linkType === 'internal' && state.link.doc
      ? (references[referenceKey(state.link.doc.relationTo, state.link.doc.value)]?.label ??
        `Page #${state.link.doc.value}`)
      : (state.link.url ?? '')
    : null;

  return (
    <div className="border-b border-slate-200">
      <div role="toolbar" aria-label="Text" className="flex flex-wrap items-center gap-0.5 p-1">
        <select
          aria-label="Text style"
          value={
            state.block === 'bullet' || state.block === 'number' ? '' : (state.block ?? 'paragraph')
          }
          onChange={(event) => setBlock(event.target.value)}
          className="mr-1 rounded border border-slate-200 bg-white px-1.5 py-1 text-xs"
        >
          {(state.block === 'bullet' || state.block === 'number') && <option value="">List</option>}
          {BLOCK_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
          {/* An h5 already in the content is kept and shown; new text offers h2 to h4. */}
          {state.block === 'h5' && <option value="h5">Heading 5</option>}
        </select>
        <Tool
          label="Bold (⌘B)"
          pressed={state.bold}
          onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')}
        >
          <b>B</b>
        </Tool>
        <Tool
          label="Italic (⌘I)"
          pressed={state.italic}
          onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic')}
        >
          <i className="font-serif">I</i>
        </Tool>
        <Tool
          label="Underline (⌘U)"
          pressed={state.underline}
          onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline')}
        >
          <u>U</u>
        </Tool>
        <Tool
          label="Brand blue"
          pressed={state.blue}
          onClick={() => editor.update(() => $toggleBrandBlue())}
        >
          <span className="font-bold" style={{ color: BRAND_BLUE }}>
            A
          </span>
        </Tool>
        <Tool label="Link (⌘K)" pressed={state.link !== null || open === 'link'} onClick={openLink}>
          <span className="text-xs font-semibold underline">Link</span>
        </Tool>
        <Divider />
        <Tool
          label="Bulleted list"
          pressed={state.block === 'bullet'}
          onClick={() => toggleList('bullet')}
        >
          <span className="text-xs">• List</span>
        </Tool>
        <Tool
          label="Numbered list"
          pressed={state.block === 'number'}
          onClick={() => toggleList('number')}
        >
          <span className="text-xs">1. List</span>
        </Tool>
        <Tool
          label="Horizontal line"
          onClick={() => editor.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined)}
        >
          <span className="text-xs">―</span>
        </Tool>
        <Divider />
        <Tool
          label="Image"
          pressed={open === 'image'}
          onClick={() => {
            remember();
            setOpen(open === 'image' ? null : 'image');
          }}
        >
          <span className="text-xs">Image</span>
        </Tool>
        {(field.blocks?.length ?? 0) > 0 && (
          <Tool label="Add a block at the cursor" onClick={insertBlock}>
            <span className="text-xs font-semibold text-teal-800">+ Block</span>
          </Tool>
        )}
      </div>

      {linkTarget !== null && open !== 'link' && (
        <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50 px-2 py-1 text-xs">
          <span className="text-slate-500">Link to</span>
          <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{linkTarget}</span>
          {state.link?.newTab && <span className="text-slate-500">new tab</span>}
          <button
            type="button"
            onClick={openLink}
            className="font-semibold text-teal-800 hover:underline"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => editor.update(() => $removeLink())}
            className="font-semibold text-red-700 hover:underline"
          >
            Remove
          </button>
        </div>
      )}

      {open === 'link' && (
        <LinkForm
          initial={state.link}
          message={message}
          onApply={applyLink}
          onCancel={() => {
            setOpen(null);
            editor.focus();
          }}
        />
      )}
      {open === 'image' && (
        <div className="border-t border-slate-100 p-2">
          <DocumentPicker
            collections={['media']}
            onChoose={(_collection, option) => insertImage(option.id)}
            onClose={() => setOpen(null)}
          />
        </div>
      )}
    </div>
  );
}

/** A block or image goes where the cursor is, or at the end if the text was never focused. */
function insertAtCursor(node: LexicalNode) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return $getRoot().append(node);
  // After the selected words, never in their place.
  if (!selection.isCollapsed()) {
    const end = selection.isBackward() ? selection.anchor : selection.focus;
    selection.anchor.set(end.key, end.offset, end.type);
    selection.focus.set(end.key, end.offset, end.type);
  }
  $insertNodes([node]);
}

function Tool({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      // Keep the text's selection: a toolbar click must not take the focus first.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`min-w-7 rounded px-1.5 py-1 text-sm ${
        pressed ? 'bg-teal-100 text-teal-900' : 'text-slate-700 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  );
}

const Divider = () => <span aria-hidden className="mx-1 h-5 w-px bg-slate-200" />;

/** Where a link goes: a page or author of the site, or an address; and whether in a new tab. */
function LinkForm({
  initial,
  message,
  onApply,
  onCancel,
}: {
  initial: LinkFields | null;
  message: string | null;
  onApply: (fields: LinkFields) => void;
  onCancel: () => void;
}) {
  const { references } = usePanel();
  const [type, setType] = useState<'internal' | 'custom'>(initial?.linkType ?? 'internal');
  const [doc, setDoc] = useState(initial?.doc ?? null);
  const [url, setUrl] = useState(initial?.url ?? '');
  const [newTab, setNewTab] = useState(initial?.newTab ?? false);
  const [error, setError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(!initial?.doc);

  const apply = () => {
    if (type === 'internal') {
      if (!doc) return setError('Choose the page to link to.');
      return onApply({ linkType: 'internal', doc, newTab });
    }
    const address = url.trim();
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(address)) {
      return setError('Start the address with https://, /, #, mailto: or tel:.');
    }
    onApply({ linkType: 'custom', url: address, newTab });
  };

  return (
    <div
      className="space-y-2 border-t border-slate-100 bg-slate-50 p-2 text-sm"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <div role="radiogroup" aria-label="Link to" className="flex gap-3 text-xs">
        {(['internal', 'custom'] as const).map((value) => (
          <label key={value} className="flex items-center gap-1">
            <input type="radio" checked={type === value} onChange={() => setType(value)} />
            {value === 'internal' ? 'A page of the site' : 'An address (URL)'}
          </label>
        ))}
      </div>
      {type === 'internal' ? (
        doc && !choosing ? (
          <div className="flex items-center gap-2 rounded border border-slate-200 bg-white px-2 py-1.5">
            <span className="min-w-0 flex-1 truncate">
              {references[referenceKey(doc.relationTo, doc.value)]?.label ?? `#${doc.value}`}
            </span>
            <button
              type="button"
              onClick={() => setChoosing(true)}
              className="text-xs font-semibold text-teal-800"
            >
              Change
            </button>
          </div>
        ) : (
          <DocumentPicker
            collections={['pages', 'authors']}
            onChoose={(collection, option) => {
              setDoc({ relationTo: collection, value: option.id });
              setChoosing(false);
              setError(null);
            }}
            onClose={() => (doc ? setChoosing(false) : onCancel())}
          />
        )
      ) : (
        <input
          autoFocus
          aria-label="Address"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              apply();
            }
          }}
          placeholder="https://…"
          className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 outline-none focus:border-teal-600"
        />
      )}
      <label className="flex items-center gap-1.5 text-xs">
        <input
          type="checkbox"
          checked={newTab}
          onChange={(event) => setNewTab(event.target.checked)}
        />
        Open in a new tab
      </label>
      {(error ?? message) && (
        <p role="alert" className="text-xs text-red-700">
          {error ?? message}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={apply}
          className="rounded bg-teal-700 px-3 py-1 text-xs font-semibold text-white hover:bg-teal-800"
        >
          {initial ? 'Save link' : 'Add link'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded px-2 text-xs text-slate-600 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
