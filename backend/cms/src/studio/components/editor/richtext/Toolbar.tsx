'use client';

import { $insertDataTransferForRichText } from '@lexical/clipboard';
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
  KEY_ESCAPE_COMMAND,
  KEY_MODIFIER_COMMAND,
  REDO_COMMAND,
  UNDO_COMMAND,
  type BaseSelection,
  type LexicalNode,
  type TextFormatType,
} from 'lexical';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';

import { pageAnchors } from '@/studio/editor-actions';
import { anchorsIn, cleanAnchor, isAnchor, type PageAnchor } from '@/studio/lib/anchors';
import { newId, newRow } from '@/studio/lib/lists';
import {
  $applyLink,
  $clearFormatting,
  $copyFormat,
  $currentAlignment,
  $currentBlockType,
  $insertPlainText,
  $pasteFormat,
  $removeLink,
  $replaceForAi,
  $selectedLink,
  $selectionColor,
  $selectionSize,
  $setAlignment,
  $setBlockType,
  $setColor,
  $setSize,
  $textForAi,
  ALIGNMENTS,
  MORE_TEXT_COLORS,
  TEXT_SIZES,
  type Alignment,
  type BlockType,
  type CopiedFormat,
} from '@/studio/lib/richtext/commands';
import {
  $createBlockNode,
  $createUploadNode,
  SAFE_HREF,
  type LinkFields,
} from '@/studio/lib/richtext/nodes';
import {
  $insertTable,
  $tableAction,
  $tablePosition,
  MAX_TABLE_COLUMNS,
  MAX_TABLE_ROWS,
  type TableAction,
  type TablePosition,
} from '@/studio/lib/richtext/tables';
import {
  $exportText,
  $insertImported,
  $nodesFromFile,
  EXPORTS,
  IMPORT_ACCEPT,
  importKindOf,
  type ExportKind,
} from '@/studio/lib/richtext/transfer';
import { referenceKey } from '@/studio/lib/references';
import { fieldLabel } from '@/studio/lib/selection';

import { Floating } from '@/studio/components/shell/Floating';
import { AiIcon, Icon, type IconName } from '@/studio/components/shell/icons';

import { AssistPanel } from '../AiAssist';
import { usePanel } from '../panel';
import { DocumentPicker } from '../ReferenceField';
import { useRichText } from './RichTextField';
import { useDismiss } from '@/studio/hooks/useDismiss';
import { PALETTE } from '@/studio/lib/palette';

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
  /** Nothing is selected (a cursor only): Copy and Cut have nothing to take. */
  collapsed: boolean;
}

const NO_FORMATS = Object.fromEntries(FORMATS.map((format) => [format, false])) as Record<
  Format,
  boolean
>;

/** The text formats, as the toolbar shows them (studio-admin.md §20), with their shortcuts. */
const FORMAT_TOOLS: { format: Format; label: string; icon: IconName }[] = [
  { format: 'bold', label: 'Bold (⌘B)', icon: 'bold' },
  { format: 'italic', label: 'Italic (⌘I)', icon: 'italic' },
  { format: 'strikethrough', label: 'Strikethrough (⌘⇧X)', icon: 'strikethrough' },
  { format: 'underline', label: 'Underline (⌘U)', icon: 'underline' },
  { format: 'superscript', label: 'Superscript', icon: 'superscript' },
  { format: 'subscript', label: 'Subscript', icon: 'subscript' },
  { format: 'code', label: 'Inline code', icon: 'code' },
  { format: 'highlight', label: 'Highlight', icon: 'highlight' },
];

const ALIGN_KEYS: Record<string, Alignment | undefined> = {
  l: 'left',
  e: 'center',
  r: 'right',
  j: 'justify',
};

type StyleType = Exclude<BlockType, 'bullet' | 'number'>;

/** The text style menu: a paragraph or a heading 1 to 6 (Quote has its own button). */
const BLOCK_TYPES: { value: StyleType; label: string; short: string; icon: IconName }[] = [
  { value: 'paragraph', label: 'Paragraph', short: 'Text', icon: 'pilcrow' },
  { value: 'h1', label: 'Heading 1', short: 'H1', icon: 'heading1' },
  { value: 'h2', label: 'Heading 2', short: 'H2', icon: 'heading2' },
  { value: 'h3', label: 'Heading 3', short: 'H3', icon: 'heading3' },
  { value: 'h4', label: 'Heading 4', short: 'H4', icon: 'heading4' },
  { value: 'h5', label: 'Heading 5', short: 'H5', icon: 'heading5' },
  { value: 'h6', label: 'Heading 6', short: 'H6', icon: 'heading6' },
];

/** Emoji for the picker: the ones page copy uses most. */
const EMOJI = [
  '😀', '😊', '😉', '😍', '🤔', '😎', '🙌', '👏',
  '👍', '👉', '👋', '🙏', '💪', '❤️', '💙', '💚',
  '✅', '❌', '⚠️', '❗', '❓', '⭐', '🌟', '✨',
  '🔥', '🎉', '🎁', '💡', '📌', '📞', '📧', '📅',
  '💰', '💵', '🏥', '💊', '🩺', '🏠', '🚗', '🛡️',
]; // prettier-ignore

type Menu = 'style' | 'color' | 'size' | 'emoji' | 'file' | null;
type Panel = 'link' | 'image' | 'table' | 'ai' | null;

/** The text's toolbar (studio.md §8, milestone 5; all tools shown: studio-admin.md §20). */
export function Toolbar() {
  const [editor] = useLexicalComposerContext();
  const { path, field } = useRichText();
  const { schema, pickBlock, select, references, ai } = usePanel();
  const { fullScreen, setFullScreen } = useRichText();
  const [state, setState] = useState<State>({
    block: null,
    align: 'left',
    formats: NO_FORMATS,
    color: '',
    size: '',
    link: null,
    table: null,
    collapsed: true,
  });
  const [history, setHistory] = useState({ undo: false, redo: false });
  const [open, setOpen] = useState<Panel>(null);
  const [linkKind, setLinkKind] = useState<LinkKind | undefined>(undefined);
  const [menu, setMenu] = useState<Menu>(null);
  // A ref, not state: the picker's callback is made before a state update would land.
  const saved = useRef<BaseSelection | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [aiText, setAiText] = useState('');
  const [painter, setPainter] = useState<CopiedFormat | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const aiId = useId();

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
            collapsed: selection.isCollapsed(),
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

  // The format painter, once picked up: the next words selected with the mouse or the keyboard
  // take the look, then it is put away. Esc puts it away unused.
  useEffect(() => {
    if (!painter) return;
    const root = editor.getRootElement();
    const paint = () =>
      // After the browser has moved the selection.
      setTimeout(() => {
        let painted = false;
        editor.update(() => {
          painted = $pasteFormat(painter);
        });
        if (painted) setPainter(null);
      });
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.shiftKey) paint();
    };
    root?.addEventListener('mouseup', paint);
    root?.addEventListener('keyup', onKeyUp);
    root?.style.setProperty('cursor', 'copy');
    const escape = editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      () => {
        setPainter(null);
        return true;
      },
      COMMAND_PRIORITY_NORMAL,
    );
    return () => {
      root?.removeEventListener('mouseup', paint);
      root?.removeEventListener('keyup', onKeyUp);
      root?.style.removeProperty('cursor');
      escape();
    };
  }, [editor, painter]);

  const format = (name: Format) => editor.dispatchCommand(FORMAT_TEXT_COMMAND, name);
  const closeMenu = () => setMenu(null);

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
  /** Paste with its formatting, as ⌘V does (bold, links, lists and headings come along). */
  const paste = async () => {
    remember();
    setMessage(null);
    const data = new DataTransfer();
    try {
      for (const item of await navigator.clipboard.read()) {
        for (const type of ['text/html', 'text/plain'] as const) {
          if (item.types.includes(type)) {
            data.setData(type, await (await item.getType(type)).text());
          }
        }
      }
    } catch {
      return setMessage('The browser did not allow reading the clipboard: press ⌘V instead.');
    }
    if (data.types.length === 0) return setMessage('The clipboard has no text to paste.');
    atSaved(() => {
      const selection = $getSelection();
      if (selection) $insertDataTransferForRichText(data, selection, editor);
    });
    editor.focus();
  };
  /** Copy and Cut go through the browser, so Lexical's own copy (formats, links) runs. */
  const clipboard = (command: 'copy' | 'cut') => {
    setMessage(null);
    editor.focus();
    if (!document.execCommand(command)) {
      setMessage(`The browser did not allow it: press ${command === 'copy' ? '⌘C' : '⌘X'}.`);
    }
  };

  const openLink = (kind?: LinkKind) => {
    remember();
    setMessage(null);
    setLinkKind(kind);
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

  const insertEmoji = (emoji: string) => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) selection.insertText(emoji);
    });
    setMenu(null);
    editor.focus();
  };

  const openAi = () => {
    if (open === 'ai') return setOpen(null);
    remember();
    setAiText(editor.getEditorState().read(() => $textForAi()));
    setOpen('ai');
  };
  const applyAi = (text: string) => {
    atSaved(() => $replaceForAi(text));
    ai?.offerUndo(`“${fieldLabel(field)}” text replaced with AI text.`, () =>
      editor.dispatchCommand(UNDO_COMMAND, undefined),
    );
    setOpen(null);
    editor.focus();
  };

  const exportAs = (kind: ExportKind) => {
    setMenu(null);
    const type = EXPORTS.find((option) => option.kind === kind)!;
    const contents = editor.read(() => $exportText(kind, editor));
    const name =
      fieldLabel(field)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'text';
    const url = URL.createObjectURL(new Blob([contents], { type: type.type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}.${type.extension}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importFile = async (file: File) => {
    const contents = await file.text().catch(() => null);
    if (contents === null) return setMessage('The file could not be read.');
    atSaved(() => $insertImported($nodesFromFile(contents, importKindOf(file.name), editor)));
    setMessage(null);
    editor.focus();
  };

  const togglePainter = () => {
    if (painter) return setPainter(null);
    const copied = editor.getEditorState().read(() => $copyFormat());
    if (!copied) return setMessage('Put the cursor in the text whose look to copy first.');
    setMessage(null);
    setPainter(copied);
  };

  const setBlock = (value: StyleType) => editor.update(() => $setBlockType(value));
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

  const inList = state.block === 'bullet' || state.block === 'number';
  const style = BLOCK_TYPES.find((type) => type.value === state.block);
  const hasBlocks = (field.blocks?.length ?? 0) > 0;

  return (
    <div
      className={`border-b border-slate-200 bg-surface ${
        fullScreen ? 'rounded-t-lg' : 'sticky top-0 z-10 rounded-t-md'
      }`}
    >
      <div
        role="toolbar"
        aria-label="Text"
        className="flex flex-wrap items-center gap-x-3 gap-y-0.5 p-1"
      >
        <Group>
          <Popover
            label="Text style"
            open={menu === 'style'}
            onToggle={(on) => setMenu(on ? 'style' : null)}
            button={
              <span className="flex items-center gap-1 px-0.5 text-xs font-semibold">
                <span className="min-w-8 text-left">
                  {inList ? 'List' : state.block === 'quote' ? 'Quote' : (style?.short ?? 'Text')}
                </span>
                <Icon name="chevronDown" width={14} height={14} />
              </span>
            }
          >
            <div role="menu" aria-label="Text style" className="w-52 py-1">
              {BLOCK_TYPES.map((type) => (
                <MenuItem
                  key={type.value}
                  radio
                  icon={type.icon}
                  checked={state.block === type.value}
                  onClick={() => {
                    setBlock(type.value);
                    closeMenu();
                  }}
                >
                  {type.label}
                </MenuItem>
              ))}
            </div>
          </Popover>
          {ai && <AiTool open={open === 'ai'} controls={aiId} onClick={openAi} />}
        </Group>
        <Group>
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
          <Tool
            label="Quote"
            pressed={state.block === 'quote'}
            onClick={() => setBlock(state.block === 'quote' ? 'paragraph' : 'quote')}
          >
            <Icon name="quote" width={18} height={18} />
          </Tool>
          <Tool
            label="Horizontal line"
            onClick={() => editor.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined)}
          >
            <Icon name="horizontalRule" width={18} height={18} />
          </Tool>
          <Tool
            label="Link (⌘K)"
            pressed={state.link !== null || (open === 'link' && linkKind === undefined)}
            onClick={() => openLink()}
          >
            <Icon name="link" width={18} height={18} />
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
        </Group>
        <Group>
          <Tool
            label="Link to a section of this page"
            pressed={open === 'link' && linkKind === 'section'}
            onClick={() => openLink('section')}
          >
            <Icon name="anchor" width={18} height={18} />
          </Tool>
          <Tool
            label={state.table ? 'Images cannot go in a table' : 'Image'}
            disabled={state.table !== null}
            pressed={open === 'image'}
            onClick={() => {
              remember();
              setOpen('image');
            }}
          >
            <Icon name="image" width={18} height={18} />
          </Tool>
          <Popover
            label="Emoji"
            open={menu === 'emoji'}
            onToggle={(on) => setMenu(on ? 'emoji' : null)}
            button={<Icon name="emoji" width={18} height={18} />}
          >
            <div role="menu" aria-label="Emoji" className="grid w-72 grid-cols-8 gap-0.5 p-2">
              {EMOJI.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  role="menuitem"
                  aria-label={emoji}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insertEmoji(emoji)}
                  className="flex size-8 items-center justify-center rounded-md text-lg hover:bg-slate-100"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </Popover>
          {hasBlocks && (
            <Tool
              label={state.table ? 'Blocks cannot go in a table' : 'Add a block at the cursor'}
              disabled={state.table !== null}
              onClick={insertBlock}
            >
              <Icon
                name="insertBlock"
                width={18}
                height={18}
                className={state.table ? undefined : 'text-brand-text'}
              />
            </Tool>
          )}
          {ALIGNMENTS.map(({ value, label, keys }) => (
            <Tool
              key={value}
              label={`${label} (${keys})`}
              pressed={state.align === value && value !== 'left'}
              onClick={() => editor.update(() => $setAlignment(value))}
            >
              <Icon name={ALIGN_ICONS[value]} width={18} height={18} />
            </Tool>
          ))}
        </Group>
        <Group>
          {FORMAT_TOOLS.map(({ format: name, label, icon }) => (
            <Tool
              key={name}
              label={label}
              pressed={state.formats[name]}
              onClick={() => format(name)}
            >
              <Icon name={icon} width={18} height={18} />
            </Tool>
          ))}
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
            <TextColorMenu
              current={state.color}
              onPick={(color) => {
                editor.update(() => $setColor(color));
                closeMenu();
              }}
            />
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
                    closeMenu();
                  }}
                >
                  <span style={size.value ? { fontSize: size.value } : undefined}>
                    {size.label}
                  </span>
                </MenuItem>
              ))}
            </div>
          </Popover>
          <Tool label="Clear formatting" onClick={() => editor.update(() => $clearFormatting())}>
            <Icon name="eraser" width={18} height={18} />
          </Tool>
        </Group>
        <Group>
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
        </Group>
        <Group>
          <Tool label="Copy (⌘C)" disabled={state.collapsed} onClick={() => clipboard('copy')}>
            <Icon name="copy" width={18} height={18} />
          </Tool>
          <Tool label="Cut (⌘X)" disabled={state.collapsed} onClick={() => clipboard('cut')}>
            <Icon name="cut" width={18} height={18} />
          </Tool>
          <Tool label="Paste (⌘V)" onClick={() => void paste()}>
            <Icon name="clipboard" width={18} height={18} />
          </Tool>
          <Tool label="Paste as plain text (⌘⇧V)" onClick={() => void pastePlain()}>
            <Icon name="pastePlain" width={18} height={18} />
          </Tool>
          <Popover
            label="Import and export"
            open={menu === 'file'}
            onToggle={(on) => setMenu(on ? 'file' : null)}
            button={
              <span className="flex items-center gap-0.5">
                <Icon name="fileExport" width={18} height={18} />
                <Icon name="chevronDown" width={12} height={12} />
              </span>
            }
          >
            <div role="menu" aria-label="Import and export" className="w-60 py-1">
              {!field.tableOnly && (
                <>
                  <MenuItem
                    onClick={() => {
                      remember();
                      closeMenu();
                      fileInput.current?.click();
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <Icon name="fileImport" width={16} height={16} />
                      Import a file at the cursor…
                    </span>
                  </MenuItem>
                  <p className="px-3 pb-1 pl-9 text-2xs text-slate-500">
                    Markdown, web page (.html) or text. From Word: copy and paste.
                  </p>
                  <hr className="my-1 border-slate-100" />
                </>
              )}
              <p className="px-3 py-1 text-2xs font-semibold tracking-wide text-slate-500 uppercase">
                Export as
              </p>
              {EXPORTS.map((option) => (
                <MenuItem key={option.kind} onClick={() => exportAs(option.kind)}>
                  <span className="flex items-center gap-2">
                    <Icon name="download" width={16} height={16} />
                    {option.label}
                  </span>
                </MenuItem>
              ))}
            </div>
          </Popover>
          <input
            ref={fileInput}
            type="file"
            accept={IMPORT_ACCEPT}
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void importFile(file);
            }}
          />
          {!field.tableOnly && (
            <Tool
              label={state.table ? 'A table cannot go in a table' : 'Table'}
              disabled={state.table !== null}
              pressed={open === 'table'}
              onClick={() => {
                remember();
                setOpen('table');
              }}
            >
              <Icon name="table" width={18} height={18} />
            </Tool>
          )}
          <Tool
            label="Format painter"
            tip={
              painter
                ? 'On: select the words to give this look. Click again or press Esc to stop.'
                : undefined
            }
            pressed={painter !== null}
            onClick={togglePainter}
          >
            <Icon name="formatPainter" width={18} height={18} />
          </Tool>
        </Group>
      </div>
      {painter && (
        <p className="border-t border-slate-100 px-2 py-1 text-xs text-slate-600">
          Format painter on: select the words to give this look. Esc to stop.
        </p>
      )}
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
            onClick={() => openLink()}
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

      {open === 'ai' && ai && (
        <div className="border-t border-slate-100 px-2 pb-2">
          <AssistPanel
            id={aiId}
            field={{ ...field, type: 'textarea', label: fieldLabel(field) }}
            text={aiText}
            assist={ai}
            onUse={applyAi}
            onClose={() => {
              setOpen(null);
              editor.focus();
            }}
          />
        </div>
      )}
      {open === 'link' && (
        <LinkForm
          key={linkKind ?? 'link'}
          initial={state.link}
          kind={linkKind}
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

/** Tools that belong together: they wrap to the next row as one. */
const Group = ({ children }: { children: ReactNode }) => (
  <div role="group" className="flex items-center gap-0.5">
    {children}
  </div>
);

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

/**
 * What each tool does, shown under its name when the pointer rests on it (keyed by the tool's
 * name without its shortcut). A tool that is greyed out shows only why.
 */
const TIPS: Record<string, string> = {
  'Text style': 'Make the block a paragraph or a heading (H1–H6).',
  AI: 'Write, rewrite, shorten, expand, fix the grammar or change the tone of the selected words. With nothing selected, AI works on the whole paragraph.',
  'Bulleted list': 'Turn the paragraph into a bulleted list, or back into text.',
  'Numbered list': 'Turn the paragraph into a numbered list, or back into text.',
  Quote: 'Show the paragraph as a quote, or back as plain text.',
  'Horizontal line': 'Add a dividing line after the cursor.',
  Link: 'Link the selected words to a page of the site, a section or an address.',
  'Full screen': 'Edit the text in a large window, for long copy.',
  'Leave full screen': 'Back to the side panel.',
  'Link to a section of this page':
    'Link the selected words to a section of this page, by its anchor (#how-it-works).',
  Image: 'Insert an image from the media library at the cursor.',
  Emoji: 'Insert an emoji at the cursor.',
  'Add a block at the cursor': 'Insert a block (table, chart, cards…) at the cursor.',
  'Align left': 'Line the paragraph up on the left (the default).',
  'Align centre': 'Centre the paragraph.',
  'Align right': 'Line the paragraph up on the right.',
  Justify: 'Stretch the paragraph’s lines to both edges.',
  Bold: 'Make the selected words bold.',
  Italic: 'Make the selected words italic.',
  Strikethrough: 'Cross out the selected words.',
  Underline: 'Underline the selected words.',
  Superscript: 'Raise the selected characters, as in m² or a footnote mark¹.',
  Subscript: 'Lower the selected characters, as in H₂O.',
  'Inline code': 'Show the selected words in a code font.',
  Highlight: 'Mark the selected words with a highlight colour.',
  'Text colour': 'Colour the selected words with one of the brand colours.',
  'Text size': 'Make the selected words smaller or larger than the text around them.',
  'Clear formatting':
    'Remove bold, italic, colour, size and the other formats from the selection. Links and headings stay.',
  Undo: 'Undo the last change.',
  Redo: 'Redo the change you undid.',
  Copy: 'Copy the selected text with its formatting.',
  Cut: 'Cut the selected text with its formatting.',
  Paste: 'Paste with formatting: bold, links, lists and headings come along.',
  'Paste as plain text':
    'Paste the words only, without the formatting of where they came from (Word, Google Docs).',
  'Import and export': 'Import a Markdown, web page or text file, or download this text as one.',
  Table: 'Insert a table: choose its rows, columns and a header row.',
  'Format painter':
    'Copy the look of the text at the cursor, then select other words to give them that look.',
};

/** "Bold (⌘B)" → name "Bold", keys "⌘B". */
function splitLabel(label: string): { name: string; keys?: string } {
  const match = /^(.*) \(([^()]+)\)$/.exec(label);
  return match ? { name: match[1]!, keys: match[2] } : { name: label };
}

/**
 * A tool's tooltip (name, shortcut and what it does): after a short rest of the pointer, or at
 * once when the tool is reached with the keyboard. Replaces the browser's slow `title`.
 */
function useTip(label: string, tip?: string) {
  const anchor = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [shown, setShown] = useState(false);
  const id = useId();
  useEffect(() => () => clearTimeout(timer.current), []);
  const hide = () => {
    clearTimeout(timer.current);
    setShown(false);
  };
  const { name, keys } = splitLabel(label);
  const description = tip ?? TIPS[name];
  return {
    anchor,
    hide,
    describedBy: shown ? id : undefined,
    /** On the wrapper, so a greyed-out (disabled) tool still says why. */
    hover: {
      onMouseEnter: () => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setShown(true), 350);
      },
      onMouseLeave: hide,
    },
    focus: {
      onFocus: (event: FocusEvent<HTMLElement>) => {
        if (event.currentTarget.matches(':focus-visible')) setShown(true);
      },
      onBlur: hide,
      onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => {
        if (event.key === 'Escape') hide();
      },
    },
    bubble: shown ? (
      <TipBubble anchor={anchor} id={id} name={name} keys={keys} description={description} />
    ) : null,
  };
}

function TipBubble({
  anchor,
  id,
  name,
  keys,
  description,
}: {
  anchor: RefObject<HTMLSpanElement | null>;
  id: string;
  name: string;
  keys?: string;
  description?: string;
}) {
  const bubble = useRef<HTMLDivElement>(null);
  return (
    <Floating anchor={anchor} floatingRef={bubble} align="center">
      <div
        id={id}
        role="tooltip"
        className="pointer-events-none max-w-64 rounded-md bg-ink px-2.5 py-1.5 text-xs leading-snug text-surface shadow-lg"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="font-semibold">{name}</span>
          {keys && <kbd className="font-sans text-2xs opacity-70">{keys}</kbd>}
        </span>
        {description && <span className="mt-0.5 block opacity-80">{description}</span>}
      </div>
    </Floating>
  );
}

function Tool({
  label,
  tip,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  /** What the tool does, when TIPS does not say it (or says it differently now). */
  tip?: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const { anchor, hide, describedBy, hover, focus, bubble } = useTip(label, tip);
  return (
    <span ref={anchor} className="inline-flex" {...hover}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={pressed}
        aria-describedby={describedBy}
        disabled={disabled}
        // Keep the text's selection: a toolbar click must not take the focus first.
        onMouseDown={(event) => {
          event.preventDefault();
          hide();
        }}
        onClick={onClick}
        {...focus}
        className={`inline-flex h-8 min-w-8 items-center justify-center rounded px-1.5 text-sm ${
          pressed ? 'bg-teal-100 text-teal-900' : 'text-slate-800 hover:bg-slate-100'
        } disabled:text-slate-400 disabled:hover:bg-transparent`}
      >
        {children}
      </button>
      {bubble}
    </span>
  );
}

/** The AI tool: the AI accent, and the same tooltip as the other tools. */
function AiTool({
  open,
  controls,
  onClick,
}: {
  open: boolean;
  controls: string;
  onClick: () => void;
}) {
  const { anchor, hide, describedBy, hover, focus, bubble } = useTip('AI');
  return (
    <span ref={anchor} className="inline-flex" {...hover}>
      <button
        type="button"
        aria-label="AI for the selected text"
        aria-expanded={open}
        aria-controls={open ? controls : undefined}
        aria-describedby={describedBy}
        onMouseDown={(event) => {
          event.preventDefault();
          hide();
        }}
        onClick={onClick}
        {...focus}
        className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-semibold text-ai-text transition-[border-color,box-shadow] ${
          open
            ? 'border-ai bg-ai-soft shadow-[0_0_0_3px_var(--ds-ai-glow)]'
            : 'border-ai-line bg-ai-soft hover:border-ai'
        }`}
      >
        <AiIcon width={16} height={16} />
        AI
      </button>
      {!open && bubble}
    </span>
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
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { anchor: wrapper, hide, describedBy, hover, focus, bubble } = useTip(label);
  useDismiss(open, () => onToggle(false), [wrapper, panel], { escape: false });
  return (
    <span ref={wrapper} className="relative inline-flex" {...hover}>
      <button
        ref={anchor}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-describedby={describedBy}
        onMouseDown={(event) => {
          event.preventDefault();
          hide();
        }}
        onClick={() => onToggle(!open)}
        {...focus}
        className={`inline-flex h-8 min-w-8 items-center justify-center rounded px-1.5 text-sm ${
          pressed || open ? 'bg-teal-100 text-teal-900' : 'text-slate-800 hover:bg-slate-100'
        }`}
      >
        {button}
      </button>
      {!open && bubble}
      {open && (
        <Floating anchor={anchor} floatingRef={panel}>
          <div className="rounded-lg border border-slate-200 bg-surface shadow-lg">{children}</div>
        </Floating>
      )}
    </span>
  );
}

/**
 * The text colour menu: a row of swatches per palette scale (Blue, Green, Grey, lightest to
 * darkest), then the other colours text uses and "No colour". The colour pointed at or
 * focused is named under the swatches, with its hex.
 */
function TextColorMenu({
  current,
  onPick,
}: {
  current: string | null;
  onPick: (color: string | null) => void;
}) {
  const [shown, setShown] = useState<{ label: string; value: string } | null>(null);
  const rows = [
    ...PALETTE.map((scale) => ({ name: scale.name, colors: scale.colors })),
    { name: 'More', colors: [...MORE_TEXT_COLORS] },
  ];
  const chosen = rows.flatMap((row) => row.colors).find((color) => color.value === current);
  const named = shown ?? chosen ?? null;
  return (
    <div role="menu" aria-label="Text colour" className="p-2" onMouseLeave={() => setShown(null)}>
      {rows.map((row) => (
        <div
          key={row.name}
          role="group"
          aria-label={row.name}
          className="mb-1.5 flex items-center gap-2"
        >
          <span className="w-11 shrink-0 text-[11px] font-semibold text-slate-500">{row.name}</span>
          <div className="flex gap-1">
            {row.colors.map((color) => {
              const name = 'brand' in color && color.brand ? `${color.label} · Brand` : color.label;
              const on = current === color.value && chosen === color;
              return (
                <button
                  key={color.label}
                  type="button"
                  role="menuitemradio"
                  aria-checked={on}
                  aria-label={`${name} ${color.value}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setShown({ label: name, value: color.value })}
                  onFocus={() => setShown({ label: name, value: color.value })}
                  onClick={() => onPick(color.value)}
                  className={`size-5 rounded border ${
                    on
                      ? 'border-slate-900 ring-2 ring-teal-600 ring-offset-1'
                      : 'border-slate-900/15'
                  }`}
                  style={{ background: color.value }}
                />
              );
            })}
          </div>
        </div>
      ))}
      <div className="mt-2 flex items-center gap-2 border-t border-slate-200 pt-2">
        <span className="min-w-0 flex-1 truncate text-xs text-slate-700">
          {named ? (
            <>
              {named.label} <span className="font-mono text-slate-500">{named.value}</span>
            </>
          ) : (
            <span className="text-slate-500">Point at a colour to see its name</span>
          )}
        </span>
        <button
          type="button"
          role="menuitemradio"
          aria-checked={current === ''}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onPick(null)}
          className="flex items-center gap-1 rounded px-1.5 py-1 text-xs text-slate-600 hover:bg-slate-100"
        >
          <Icon name="ban" width={14} height={14} />
          No colour
        </button>
      </div>
    </div>
  );
}

function MenuItem({
  checked,
  disabled,
  radio,
  icon,
  keys,
  onClick,
  children,
}: {
  checked?: boolean;
  disabled?: boolean;
  /** One of a set (the alignments), rather than on or off. */
  radio?: boolean;
  /** Shown before the words in place of the tick; the checked item is shaded instead. */
  icon?: IconName;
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
      className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm disabled:text-slate-400 disabled:hover:bg-transparent ${
        icon && checked ? 'bg-slate-100' : 'hover:bg-slate-50'
      }`}
    >
      {icon ? (
        <span className="flex w-5 shrink-0 justify-center text-slate-600">
          <Icon name={icon} width={18} height={18} />
        </span>
      ) : (
        <span className="flex w-4 shrink-0 justify-center text-brand-text">
          {checked && <Icon name="check" width={14} height={14} />}
        </span>
      )}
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
  kind,
  message,
  onApply,
  onCancel,
}: {
  initial: LinkFields | null;
  /** Start on this kind of link (the anchor tool starts on a section of this page). */
  kind?: LinkKind;
  message: string | null;
  onApply: (fields: LinkFields) => void;
  onCancel: () => void;
}) {
  const { references, doc: page } = usePanel();
  // A custom "#anchor" is a section of this page (studio-admin.md §22).
  const initialType: LinkKind =
    kind ??
    (initial?.linkType === 'custom' && initial.url?.startsWith('#')
      ? 'section'
      : (initial?.linkType ?? 'internal'));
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
    if (!SAFE_HREF.test(address)) {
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
