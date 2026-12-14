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
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  COMMAND_PRIORITY_NORMAL,
  FORMAT_TEXT_COMMAND,
  KEY_MODIFIER_COMMAND,
  REDO_COMMAND,
  UNDO_COMMAND,
  type BaseSelection,
  type LexicalNode,
  type TextFormatType,
} from 'lexical';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';

import { pageAnchors } from '@/studio/editor-actions';
import { anchorsIn, cleanAnchor, isAnchor, type PageAnchor } from '@/studio/lib/anchors';
import { newId, newRow } from '@/studio/lib/lists';
import {
  $applyLink,
  $clearFormatting,
  $currentAlignment,
  $currentBlockType,
  $insertPlainText,
  $removeLink,
  $selectedLink,
  $selectionColor,
  $selectionSize,
  $setAlignment,
  $setBlockType,
  $setColor,
  $setSize,
  ALIGNMENTS,
  TEXT_COLORS,
  TEXT_SIZES,
  type Alignment,
  type BlockType,
} from '@/studio/lib/richtext/commands';
import { $createBlockNode, $createUploadNode, type LinkFields } from '@/studio/lib/richtext/nodes';
import {
  $insertTable,
  $tableAction,
  $tablePosition,
  MAX_TABLE_COLUMNS,
  MAX_TABLE_ROWS,
  type TableAction,
  type TablePosition,
} from '@/studio/lib/richtext/tables';
import { referenceKey } from '@/studio/lib/references';
import { fieldLabel } from '@/studio/lib/selection';

import { Floating } from '@/studio/components/shell/Floating';
import { Icon, type IconName } from '@/studio/components/shell/icons';

import { usePanel } from '../panel';
import { DocumentPicker } from '../ReferenceField';
import { useRichText } from './RichTextField';

/** Text formats the toolbar turns on and off (the website renders each: RichText.tsx). */
const FORMATS = [
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'superscript',
  'subscript',
  'code',
  'highlight',
] as const satisfies readonly TextFormatType[];
type Format = (typeof FORMATS)[number];

interface State {
  block: BlockType | null;
  align: Alignment;
  formats: Record<Format, boolean>;
  /** The selection's colour (upper case), '' for none, null when mixed. */
  color: string | null;
  /** The selection's size ('0.875em'...), '' for normal, null when mixed. */
  size: string | null;
  link: LinkFields | null;
  /** Where the cursor is in a table; null outside one. */
  table: TablePosition | null;
}

const NO_FORMATS = Object.fromEntries(FORMATS.map((format) => [format, false])) as Record<
  Format,
  boolean
>;

/** The ⋯ More menu's formats (studio-admin.md §20), with their usual shortcuts. */
const MORE_FORMATS: { format: Format; label: string; keys?: string }[] = [
  { format: 'strikethrough', label: 'Strikethrough', keys: '⌘⇧X' },
  { format: 'superscript', label: 'Superscript' },
  { format: 'subscript', label: 'Subscript' },
  { format: 'code', label: 'Inline code' },
  { format: 'highlight', label: 'Highlight' },
];

const ALIGN_KEYS: Record<string, Alignment | undefined> = {
  l: 'left',
  e: 'center',
  r: 'right',
  j: 'justify',
};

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
  const { fullScreen, setFullScreen } = useRichText();
  const [state, setState] = useState<State>({
    block: null,
    align: 'left',
    formats: NO_FORMATS,
    color: '',
    size: '',
    link: null,
    table: null,
  });
  const [history, setHistory] = useState({ undo: false, redo: false });
  const [open, setOpen] = useState<'link' | 'image' | 'table' | null>(null);
  const [menu, setMenu] = useState<'color' | 'size' | 'align' | 'more' | null>(null);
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
            align: $currentAlignment() ?? 'left',
            formats: Object.fromEntries(
              FORMATS.map((format) => [format, selection.hasFormat(format)]),
            ) as Record<Format, boolean>,
            color: $selectionColor(),
            size: $selectionSize(),
            link: $selectedLink()?.getFields() ?? null,
            table: $tablePosition(),
          });
        }),
      ),
    [editor],
  );
  // Undo and redo are greyed out when there is nothing to undo or redo.
  useEffect(() => {
    const undo = editor.registerCommand(
      CAN_UNDO_COMMAND,
      (can) => {
        setHistory((current) => ({ ...current, undo: can }));
        return false;
      },
      COMMAND_PRIORITY_LOW,
    );
    const redo = editor.registerCommand(
      CAN_REDO_COMMAND,
      (can) => {
        setHistory((current) => ({ ...current, redo: can }));
        return false;
      },
      COMMAND_PRIORITY_LOW,
    );
    return () => {
      undo();
      redo();
    };
  }, [editor]);
  // ⌘⇧X / Ctrl+Shift+X: strikethrough (B, I and U are Lexical's own); ⌘⇧L/E/R/J: alignment.
  useEffect(
    () =>
      editor.registerCommand(
        KEY_MODIFIER_COMMAND,
        (event) => {
          if (!(event.metaKey || event.ctrlKey) || !event.shiftKey || event.altKey) return false;
          const key = event.key.toLowerCase();
          const align = ALIGN_KEYS[key];
          if (key !== 'x' && !align) return false;
          event.preventDefault();
          if (align) editor.update(() => $setAlignment(align));
          else editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'strikethrough');
          return true;
        },
        COMMAND_PRIORITY_NORMAL,
      ),
    [editor],
  );

  const format = (name: Format) => editor.dispatchCommand(FORMAT_TEXT_COMMAND, name);
  const pastePlain = async () => {
    remember();
    setMenu(null);
    const text = await navigator.clipboard?.readText?.().catch(() => null);
    if (text === null || text === undefined) {
      return setMessage('The browser did not allow reading the clipboard: press ⌘⇧V instead.');
    }
    atSaved(() => $insertPlainText(text));
    editor.focus();
  };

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

  const insertTable = (rows: number, columns: number, headerRow: boolean) => {
    atSaved(() => $insertTable(rows, columns, headerRow));
    setOpen(null);
    editor.focus();
  };
  const tableAction = (action: TableAction) => {
    editor.update(() => $tableAction(action));
    editor.focus();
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
          `Page #${state.link.doc.value}`) +
        (cleanAnchor(state.link.anchor) ? ` › #${cleanAnchor(state.link.anchor)}` : '')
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
          className="mr-1 rounded border border-slate-200 bg-surface px-1.5 py-1 text-xs"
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
        <Tool label="Bold (⌘B)" pressed={state.formats.bold} onClick={() => format('bold')}>
          <Icon name="bold" width={18} height={18} />
        </Tool>
        <Tool label="Italic (⌘I)" pressed={state.formats.italic} onClick={() => format('italic')}>
          <Icon name="italic" width={18} height={18} />
        </Tool>
        <Tool
          label="Underline (⌘U)"
          pressed={state.formats.underline}
          onClick={() => format('underline')}
        >
          <Icon name="underline" width={18} height={18} />
        </Tool>
        <Popover
          label="Text colour"
          open={menu === 'color'}
          onToggle={(on) => setMenu(on ? 'color' : null)}
          pressed={Boolean(state.color)}
          button={
            <span className="flex flex-col items-center leading-none">
              <Icon name="textColor" width={16} height={16} />
              <span
                className="mt-0.5 h-[3px] w-4 rounded-full"
                style={{ background: state.color || 'currentColor' }}
              />
            </span>
          }
        >
          <div role="menu" aria-label="Text colour" className="grid w-44 grid-cols-4 gap-1.5 p-2">
            {TEXT_COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                role="menuitemradio"
                aria-checked={state.color === color.value}
                title={color.label}
                aria-label={color.label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  editor.update(() => $setColor(color.value));
                  setMenu(null);
                }}
                className={`size-8 rounded border ${
                  state.color === color.value
                    ? 'border-slate-900 ring-2 ring-teal-600'
                    : 'border-slate-200'
                }`}
                style={{ background: color.value }}
              />
            ))}
            <button
              type="button"
              role="menuitemradio"
              aria-checked={state.color === ''}
              title="No colour"
              aria-label="No colour"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                editor.update(() => $setColor(null));
                setMenu(null);
              }}
              className="flex size-8 items-center justify-center rounded border border-slate-200 text-slate-500"
            >
              <Icon name="ban" width={16} height={16} />
            </button>
          </div>
        </Popover>
        <Popover
          label="Text size"
          open={menu === 'size'}
          onToggle={(on) => setMenu(on ? 'size' : null)}
          pressed={Boolean(state.size)}
          button={
            <span className="flex items-baseline leading-none font-bold">
              <span className="text-[11px]">A</span>
              <span className="text-sm">A</span>
            </span>
          }
        >
          <div role="menu" aria-label="Text size" className="w-40 py-1">
            {[{ label: 'Normal', value: '' }, ...TEXT_SIZES].map((size) => (
              <MenuItem
                key={size.label}
                radio
                checked={state.size === size.value}
                onClick={() => {
                  editor.update(() => $setSize(size.value || null));
                  setMenu(null);
                }}
              >
                <span style={size.value ? { fontSize: size.value } : undefined}>{size.label}</span>
              </MenuItem>
            ))}
          </div>
        </Popover>
        <Popover
          label="Alignment"
          open={menu === 'align'}
          onToggle={(on) => setMenu(on ? 'align' : null)}
          pressed={state.align !== 'left'}
          button={<AlignIcon align={state.align} />}
        >
          <div role="menu" aria-label="Alignment" className="w-48 py-1">
            {ALIGNMENTS.map(({ value, label, keys }) => (
              <MenuItem
                key={value}
                radio
                checked={state.align === value}
                keys={keys}
                onClick={() => {
                  editor.update(() => $setAlignment(value));
                  setMenu(null);
                }}
              >
                <span className="flex items-center gap-2">
                  <AlignIcon align={value} />
                  {label}
                </span>
              </MenuItem>
            ))}
          </div>
        </Popover>
        <Tool label="Link (⌘K)" pressed={state.link !== null || open === 'link'} onClick={openLink}>
          <Icon name="link" width={18} height={18} />
        </Tool>
        <Divider />
        <Tool
          label="Bulleted list"
          pressed={state.block === 'bullet'}
          onClick={() => toggleList('bullet')}
        >
          <Icon name="listBullet" width={18} height={18} />
        </Tool>
        <Tool
          label="Numbered list"
          pressed={state.block === 'number'}
          onClick={() => toggleList('number')}
        >
          <Icon name="listNumber" width={18} height={18} />
        </Tool>
        {(field.blocks?.length ?? 0) > 0 && (
          <Tool
            label={state.table ? 'Blocks cannot go in a table' : 'Add a block at the cursor'}
            disabled={state.table !== null}
            onClick={insertBlock}
          >
            <span
              className={`flex items-center gap-0.5 text-xs font-semibold ${state.table ? '' : 'text-teal-800'}`}
            >
              <Icon name="plus" width={16} height={16} strokeWidth={2.25} />
              Block
            </span>
          </Tool>
        )}
        <Popover
          label="More text tools"
          open={menu === 'more'}
          onToggle={(on) => setMenu(on ? 'more' : null)}
          pressed={MORE_FORMATS.some(({ format: name }) => state.formats[name])}
          button={
            <span className="flex items-center gap-1 text-xs font-semibold">
              <Icon name="dots" width={16} height={16} />
              More
            </span>
          }
        >
          <div role="menu" aria-label="More text tools" className="w-56 py-1">
            {MORE_FORMATS.map(({ format: name, label, keys }) => (
              <MenuItem
                key={name}
                checked={state.formats[name]}
                keys={keys}
                onClick={() => {
                  format(name);
                  setMenu(null);
                }}
              >
                {label}
              </MenuItem>
            ))}
            <hr className="my-1 border-slate-100" />
            <MenuItem
              onClick={() => {
                editor.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined);
                setMenu(null);
              }}
            >
              Horizontal line
            </MenuItem>
            <MenuItem
              disabled={state.table !== null}
              onClick={() => {
                remember();
                setMenu(null);
                setOpen('image');
              }}
            >
              Image…
            </MenuItem>
            {!field.tableOnly && (
              <MenuItem
                disabled={state.table !== null}
                onClick={() => {
                  remember();
                  setMenu(null);
                  setOpen('table');
                }}
              >
                Table…
              </MenuItem>
            )}
            <hr className="my-1 border-slate-100" />
            <MenuItem
              onClick={() => {
                editor.update(() => $clearFormatting());
                setMenu(null);
              }}
            >
              Clear formatting
            </MenuItem>
            <MenuItem keys="⌘⇧V" onClick={() => void pastePlain()}>
              Paste as plain text
            </MenuItem>
          </div>
        </Popover>
        <span className="ml-auto flex items-center">
          <Tool
            label="Undo (⌘Z)"
            disabled={!history.undo}
            onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
          >
            <Icon name="undo" width={18} height={18} />
          </Tool>
          <Tool
            label="Redo (⌘⇧Z)"
            disabled={!history.redo}
            onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
          >
            <Icon name="redo" width={18} height={18} />
          </Tool>
          {setFullScreen && (
            <Tool
              label={fullScreen ? 'Leave full screen (Esc)' : 'Full screen'}
              pressed={fullScreen}
              onClick={() => {
                setFullScreen(!fullScreen);
                editor.focus();
              }}
            >
              <Icon name={fullScreen ? 'collapse' : 'expand'} width={18} height={18} />
            </Tool>
          )}
        </span>
      </div>
      {message && open === null && (
        <p className="border-t border-slate-100 px-2 py-1 text-xs text-red-700">{message}</p>
      )}

      {linkTarget !== null && open !== 'link' && (
        <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50 px-2 py-1 text-xs">
          <span className="text-slate-500">Link to</span>
          <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{linkTarget}</span>
          {state.link?.newTab && <span className="text-slate-500">new tab</span>}
          <button
            type="button"
            onClick={openLink}
            className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:underline"
          >
            <Icon name="pencil" width={14} height={14} />
            Edit
          </button>
          <button
            type="button"
            onClick={() => editor.update(() => $removeLink())}
            className="inline-flex items-center gap-1 font-semibold text-red-700 hover:underline"
          >
            <Icon name="unlink" width={14} height={14} />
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
      {state.table && open === null && (
        <TableBar table={state.table} onAction={tableAction} only={Boolean(field.tableOnly)} />
      )}
      {open === 'table' && (
        <TableForm
          onInsert={insertTable}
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
  disabled,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      // Keep the text's selection: a toolbar click must not take the focus first.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-8 min-w-8 items-center justify-center rounded px-1.5 text-sm ${
        pressed ? 'bg-teal-100 text-teal-900' : 'text-slate-800 hover:bg-slate-100'
      } disabled:text-slate-400 disabled:hover:bg-transparent`}
    >
      {children}
    </button>
  );
}

/** A toolbar button that opens a small menu below it; a click outside closes it. */
function Popover({
  label,
  open,
  onToggle,
  pressed,
  button,
  children,
}: {
  label: string;
  open: boolean;
  onToggle: (open: boolean) => void;
  pressed?: boolean;
  button: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !panel.current?.contains(target)) onToggle(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open, onToggle]);
  return (
    <span ref={ref} className="relative">
      <button
        ref={anchor}
        type="button"
        title={label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onToggle(!open)}
        className={`inline-flex h-8 min-w-8 items-center justify-center rounded px-1.5 text-sm ${
          pressed || open ? 'bg-teal-100 text-teal-900' : 'text-slate-800 hover:bg-slate-100'
        }`}
      >
        {button}
      </button>
      {open && (
        <Floating anchor={anchor} floatingRef={panel}>
          <div className="rounded-lg border border-slate-200 bg-surface shadow-lg">{children}</div>
        </Floating>
      )}
    </span>
  );
}

function MenuItem({
  checked,
  disabled,
  radio,
  keys,
  onClick,
  children,
}: {
  checked?: boolean;
  disabled?: boolean;
  /** One of a set (the alignments), rather than on or off. */
  radio?: boolean;
  keys?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role={checked === undefined ? 'menuitem' : radio ? 'menuitemradio' : 'menuitemcheckbox'}
      aria-checked={checked}
      disabled={disabled}
      // Keep the text's selection, as the toolbar's buttons do.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-slate-50 disabled:text-slate-400 disabled:hover:bg-transparent"
    >
      <span className="flex w-4 shrink-0 justify-center text-brand-text">
        {checked && <Icon name="check" width={14} height={14} />}
      </span>
      <span className="flex-1">{children}</span>
      {keys && <kbd className="font-sans text-xs text-slate-500">{keys}</kbd>}
    </button>
  );
}

const ALIGN_ICONS = {
  left: 'alignLeft',
  center: 'alignCenter',
  right: 'alignRight',
  justify: 'alignJustify',
} as const satisfies Record<Alignment, IconName>;

/** Lines, lined up as the text would be. */
function AlignIcon({ align }: { align: Alignment }) {
  return <Icon name={ALIGN_ICONS[align]} width={18} height={18} />;
}

type LinkKind = 'internal' | 'section' | 'custom';
const LINK_KINDS: { value: LinkKind; label: string }[] = [
  { value: 'internal', label: 'A page of the site' },
  { value: 'section', label: 'A section of this page' },
  { value: 'custom', label: 'An address (URL)' },
];

/** Rows, columns and a header row for a new table. */
function TableForm({
  onInsert,
  onCancel,
}: {
  onInsert: (rows: number, columns: number, headerRow: boolean) => void;
  onCancel: () => void;
}) {
  const [rows, setRows] = useState(3);
  const [columns, setColumns] = useState(3);
  const [headerRow, setHeaderRow] = useState(true);
  const number = (label: string, value: number, max: number, set: (value: number) => void) => (
    <label className="flex items-center gap-1.5">
      {label}
      <input
        type="number"
        aria-label={label}
        min={1}
        max={max}
        value={value}
        onChange={(event) => set(Math.min(max, Math.max(1, Number(event.target.value) || 1)))}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            onInsert(rows, columns, headerRow);
          }
        }}
        className="w-14 rounded border border-slate-300 bg-surface px-1.5 py-1 outline-none focus:border-teal-600"
      />
    </label>
  );
  return (
    <div
      role="group"
      aria-label="New table"
      className="flex flex-wrap items-center gap-3 border-t border-slate-100 bg-slate-50 p-2 text-xs"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      {number('Rows', rows, MAX_TABLE_ROWS, setRows)}
      {number('Columns', columns, MAX_TABLE_COLUMNS, setColumns)}
      <label className="flex items-center gap-1.5">
        <input
          type="checkbox"
          checked={headerRow}
          onChange={(event) => setHeaderRow(event.target.checked)}
        />
        Header row
      </label>
      <span className="ml-auto flex gap-2">
        <button
          type="button"
          onClick={() => onInsert(rows, columns, headerRow)}
          className="rounded bg-brand px-3 py-1 font-semibold text-white hover:bg-brand-hover"
        >
          Insert table
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded px-2 text-slate-600 hover:bg-slate-100"
        >
          Cancel
        </button>
      </span>
    </div>
  );
}

/** The table's tools while the cursor is in one: rows, columns, headers, delete. */
function TableBar({
  table,
  onAction,
  only,
}: {
  table: TablePosition;
  onAction: (action: TableAction) => void;
  /** The field is this one table (the Table block): it cannot be deleted, nor its last row. */
  only: boolean;
}) {
  const button = (
    action: TableAction,
    label: string,
    options: { pressed?: boolean; danger?: boolean } = {},
  ) => (
    <button
      type="button"
      aria-pressed={options.pressed}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onAction(action)}
      className={`rounded px-1.5 py-1 font-medium ${
        options.pressed
          ? 'bg-teal-100 text-teal-900'
          : options.danger
            ? 'text-red-700 hover:bg-red-50'
            : 'text-slate-700 hover:bg-slate-100'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div
      role="toolbar"
      aria-label="Table"
      className="flex flex-wrap items-center gap-0.5 border-t border-slate-100 bg-slate-50 px-2 py-1 text-xs"
    >
      <span className="mr-1 text-slate-500">
        Table · row {table.row + 1} of {table.rows}, column {table.column + 1} of {table.columns}
      </span>
      {button('rowAbove', '+ Row above')}
      {button('rowBelow', '+ Row below')}
      {button('columnLeft', '+ Column left')}
      {button('columnRight', '+ Column right')}
      <Divider />
      {button('headerRow', 'Header row', { pressed: table.headerRow })}
      {button('headerColumn', 'Header column', { pressed: table.headerColumn })}
      <Divider />
      {!(only && table.rows === 1) && button('deleteRow', 'Delete row', { danger: true })}
      {!(only && table.columns === 1) && button('deleteColumn', 'Delete column', { danger: true })}
      {!only && button('deleteTable', 'Delete table', { danger: true })}
    </div>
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
  const { references, doc: page } = usePanel();
  // A custom "#anchor" is a section of this page (studio-admin.md §22).
  const initialType: LinkKind =
    initial?.linkType === 'custom' && initial.url?.startsWith('#')
      ? 'section'
      : (initial?.linkType ?? 'internal');
  const [type, setType] = useState<LinkKind>(initialType);
  const [doc, setDoc] = useState(initial?.doc ?? null);
  const [url, setUrl] = useState(initialType === 'custom' ? (initial?.url ?? '') : '');
  const [anchor, setAnchor] = useState(
    initialType === 'section' ? cleanAnchor(initial?.url) : cleanAnchor(initial?.anchor),
  );
  const [newTab, setNewTab] = useState(initial?.newTab ?? false);
  const [error, setError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(!initial?.doc);
  // The linked page's anchors, loaded when it is chosen; this page's come from the editor.
  const [linked, setLinked] = useState<{ key: string; anchors: PageAnchor[] } | null>(null);
  const docKey = doc ? referenceKey(doc.relationTo, doc.value) : null;
  useEffect(() => {
    if (!doc || !docKey || typeof doc.value !== 'number') return;
    if (doc.relationTo !== 'pages' && doc.relationTo !== 'authors') return;
    let live = true;
    void pageAnchors({ collection: doc.relationTo, id: doc.value }).then(
      (anchors) => live && setLinked({ key: docKey, anchors }),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- docKey stands for doc
  }, [docKey]);
  const here = useMemo(() => anchorsIn(page), [page]);
  const suggestions =
    type === 'section' ? here : type === 'internal' && linked?.key === docKey ? linked.anchors : [];
  const listId = useId();

  const checkedAnchor = (required: boolean): string | null | false => {
    const value = cleanAnchor(anchor);
    if (!value) {
      if (!required) return null;
      setError('Choose the section to link to.');
      return false;
    }
    if (!isAnchor(value)) {
      setError('A section anchor has letters, digits and dashes, no spaces.');
      return false;
    }
    return value;
  };

  const apply = () => {
    if (type === 'internal') {
      if (!doc) return setError('Choose the page to link to.');
      const section = checkedAnchor(false);
      if (section === false) return;
      return onApply({
        linkType: 'internal',
        doc,
        newTab,
        ...(section ? { anchor: section } : {}),
      });
    }
    if (type === 'section') {
      const section = checkedAnchor(true);
      if (!section) return;
      return onApply({ linkType: 'custom', url: `#${section}`, newTab: false });
    }
    const address = url.trim();
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(address)) {
      return setError('Start the address with https://, /, #, mailto: or tel:.');
    }
    onApply({ linkType: 'custom', url: address, newTab });
  };
  const onEnter = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      apply();
    }
  };

  const sectionInput = (
    <div>
      <label className="flex items-center gap-2 text-xs">
        <span className="shrink-0 text-slate-600">
          {type === 'section' ? 'Section' : 'Section (optional)'}
        </span>
        <span className="flex flex-1 items-center rounded border border-slate-300 bg-surface focus-within:border-teal-600">
          <span className="pl-2 text-slate-400">#</span>
          <input
            autoFocus={type === 'section'}
            aria-label="Section anchor"
            list={listId}
            value={anchor}
            onChange={(event) => {
              setAnchor(event.target.value);
              setError(null);
            }}
            onKeyDown={onEnter}
            placeholder={suggestions[0]?.anchor ?? 'how-it-works'}
            className="w-full bg-transparent px-1 py-1.5 text-sm outline-none"
          />
        </span>
      </label>
      <datalist id={listId}>
        {suggestions.map((option) => (
          <option key={option.anchor} value={option.anchor}>
            {option.label}
          </option>
        ))}
      </datalist>
      {type === 'section' && here.length === 0 && (
        <p className="mt-1 text-xs text-slate-500">
          No section of this page has an anchor yet: give one in its “Anchor” field.
        </p>
      )}
      {cleanAnchor(anchor) &&
        suggestions.length > 0 &&
        !suggestions.some((option) => option.anchor === cleanAnchor(anchor)) && (
          <p className="mt-1 text-xs text-amber-700">
            No section on {type === 'section' ? 'this page' : 'that page'} has this anchor yet.
          </p>
        )}
    </div>
  );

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
      <div
        role="radiogroup"
        aria-label="Link to"
        className="flex flex-wrap gap-x-3 gap-y-1 text-xs"
      >
        {LINK_KINDS.map(({ value, label }) => (
          <label key={value} className="flex items-center gap-1">
            <input
              type="radio"
              checked={type === value}
              onChange={() => {
                setType(value);
                setError(null);
              }}
            />
            {label}
          </label>
        ))}
      </div>
      {type === 'internal' &&
        (doc && !choosing ? (
          <div className="flex items-center gap-2 rounded border border-slate-200 bg-surface px-2 py-1.5">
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
        ))}
      {type === 'custom' && (
        <input
          autoFocus
          aria-label="Address"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={onEnter}
          placeholder="https://…"
          className="w-full rounded border border-slate-300 bg-surface px-2 py-1.5 outline-none focus:border-teal-600"
        />
      )}
      {((type === 'internal' && doc && !choosing) || type === 'section') && sectionInput}
      <label className={`flex items-center gap-1.5 text-xs ${type === 'section' ? 'hidden' : ''}`}>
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
          className="rounded bg-brand px-3 py-1 text-xs font-semibold text-white hover:bg-brand-hover"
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
