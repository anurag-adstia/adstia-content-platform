'use client';

import {
  parsePreviewMessage,
  type BlockAction,
  type BlockTools,
  type PreviewBlock,
  type StudioMessage,
  type StudioSchema,
} from '@adstia/sdk';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { findPageAtPath, renewPreview } from '@/studio/actions';
import { setPageStatus } from '@/studio/editor-actions';
import { pageChecklist, restorePageVersion } from '@/studio/publishing-actions';
import type { PageCheck } from '@/studio/lib/checklist';
import { Icon, type IconName, AiIcon } from '@/studio/components/shell/icons';
import { useLeaveGuard } from '@/studio/components/shell/leaveGuard';
import {
  AUTHORS_FOLDER_PATH,
  contentHref,
  editorHref,
  folderCrumbs,
  folderOfPath,
  listKeyOf,
} from '@/studio/lib/content';
import { planApply } from '@/studio/lib/ai/apply';
import { articleSectionsOf } from '@/studio/lib/ai/build';
import { collectTexts, sectionPlaceOf, type EditTarget } from '@/studio/lib/ai/edit';
import { numbered, rowIdAt, rowPathById } from '@/studio/lib/ai/sectionChat';
import type { AiPageEditChange } from '@/studio/lib/ai/types';
import { payloadFormHref } from '@/studio/lib/entry';
import { linkDestination } from '@/studio/lib/links';
import type { EditedCollection } from '@/studio/lib/docRef';
import { blockTools, textBlockAt } from '@/studio/lib/blockTools';
import { problemPlace, tabOf } from '@/studio/lib/publishErrors';
import { desktopFit } from '@/studio/lib/previewFit';
import {
  clearCopied,
  copiedLabel,
  copiedRaw,
  fitProblem,
  listShape,
  onCopiedChange,
  parseCopied,
  pasteProblem,
  readCopied,
  type CopiedThing,
} from '@/studio/lib/clipboard';
import { addableBlocks, newRow, rowIdsAlong, rowOf } from '@/studio/lib/lists';
import { savedFor, type SavedSectionRow } from '@/studio/lib/saved';
import { listSavedSections, savedSectionThing } from '@/studio/saved-actions';
import { RENEW_BEFORE_SECONDS, type PreviewResult } from '@/studio/lib/preview';
import type { References } from '@/studio/lib/references';
import {
  blockLabel,
  fieldLabel,
  findField,
  pageSelection,
  resolveSelection,
} from '@/studio/lib/selection';
import { blockLists, buildTree, insertPointFor, listFieldAt, outerPlace } from '@/studio/lib/tree';
import { sectionHeadingCount } from '@/studio/lib/richtext/document';
import { getIn } from '@/studio/lib/values';

import { AiTab } from './AiTab';
import { Breadcrumb } from './Breadcrumb';
import { ContentDrawer } from './chrome/ContentDrawer';
import { HistoryPanel } from './chrome/HistoryPanel';
import { InfoPanel } from './chrome/InfoPanel';
import { LayersPanel } from './chrome/LayersPanel';
import { ChecklistDialog } from './chrome/ChecklistDialog';
import { PublishMenu } from './chrome/PublishMenu';
import { LockDialog, usePageLock } from './usePageLock';
import { FieldsPanel } from './FieldsPanel';
import { BlockPicker, type PickerList } from './lists/BlockPicker';
import { PasteDocument } from './lists/PasteDocument';
import { RowMenu } from './lists/rows';
import { RowChooser, SaveSectionDialog } from './SavedSections';
import { useListActions } from './lists/useListActions';
import { revealField, type PanelContext } from './panel';
import { SaveStatus } from './SaveStatus';
import { useDraft } from './useDraft';
import { button, AI_SOFT, cx } from '@/studio/components/ui';
import { UNREACHABLE, unreachable } from '@/studio/lib/action-result';

type Data = Record<string, unknown>;

export const DEVICES = {
  desktop: { label: 'Desktop', width: null },
  tablet: { label: 'Tablet', width: 768 },
  mobile: { label: 'Mobile', width: 390 },
} as const;
type Device = keyof typeof DEVICES;

const PREVIEW_PROBLEMS: Record<Exclude<PreviewResult, { ok: true }>['reason'], string> = {
  'signed-out':
    'Your session has ended. Sign in again in a new tab, then reload this preview. Nothing you typed is lost while this tab stays open.',
  'not-found':
    'This page can no longer be opened. It may have been deleted or moved to a site you cannot edit.',
  'no-site': 'The page’s site has no domain, so it cannot be previewed.',
  'not-configured':
    'Preview is off on this server: set PREVIEW_SECRET in the CMS .env (the web app needs the same value). Editing and saving still work.',
};

/**
 * The visual editor (docs/architecture/studio.md §2): the page's preview, with its fields beside
 * it. Selecting works both ways: click a block in the preview, or a row or crumb in the panel.
 * Changes are saved as a draft 800 ms after the last one, and the preview then re-renders it.
 */
export function Editor({
  pageId,
  site,
  doc: initialDoc,
  live: initialLive,
  schema,
  preview: initialPreview,
  references: initialReferences,
  folders,
  collection = 'pages',
  place,
  superAdmin = false,
  ai = false,
  pageTypeName,
  aiAttach = false,
}: {
  pageId: number;
  site: { id: number; slug: string; name: string; domain: string | null };
  doc: Data;
  /** The live page's status and address (the draft may differ). */
  live: { status: string; path: string | null };
  schema: StudioSchema;
  preview: PreviewResult;
  references: References;
  /** The site's folders, for the breadcrumb's names. */
  folders: { name: string; path: string }[];
  /**
   * What is edited: a page, an author (studio-editor-in-content.md §7) or the site settings
   * (§8); `schema` has its fields as root.
   */
  collection?: EditedCollection;
  /**
   * Where the document is, when not in Content (the site settings, in Settings §8): the
   * breadcrumb before its name, and where Close goes. The address stays as it is.
   */
  place?: { crumbs: { name: string; href: string }[]; title: string; closeHref: string };
  /** Payload's screens for pages, authors and folders are for super-admins only (roles.ts studioOnly). */
  superAdmin?: boolean;
  /** STUDIO_AI is on: ✨ on text fields of pages and authors (studio-ai.md §5). */
  ai?: boolean;
  /** The page's type, as editors know it ("Insurance guide"; dynamic-pages.md §7). */
  pageTypeName?: string;
  /** Files can be attached in the AI tab (studio-ai-attachments.md). */
  aiAttach?: boolean;
}) {
  const router = useRouter();
  const [live, setLive] = useState(initialLive);
  // Saved since the last publish: the live page is behind the draft.
  const [changed, setChanged] = useState(
    initialLive.status === 'published' && initialDoc._status !== 'published',
  );
  const docRef = useMemo(() => ({ collection, id: pageId }), [collection, pageId]);
  // The site settings have no page on the site: fields only. Pages and authors have a preview.
  const formOnly = collection === 'site-settings';
  const [view, setView] = useState<'preview' | 'form'>(formOnly ? 'form' : 'preview');
  const [fullScreen, setFullScreen] = useState(false);
  const [drawer, setDrawer] = useState<'layers' | 'content' | null>(null);
  const [picker, setPicker] = useState<{
    lists: PickerList[];
    at: number | null;
    /** The page's own list around a nested place, offered too: adds after the block it is in. */
    outer?: (PickerList & { at: number }) | null;
    /** Instead of adding to a list: what to do with the chosen block (a block in text). */
    onPick?: (blockType: string) => void;
  } | null>(null);
  const [shortcuts, setShortcuts] = useState(false);
  /** Paste a document (studio-admin.md §30): where its Content Sections go. */
  const [documentPlace, setDocumentPlace] = useState<{
    listPath: string;
    at: number;
    where: string;
    /** The rows the list's path goes through: rows moved meanwhile make it another list. */
    along: string;
  } | null>(null);
  // Saved sections (studio-admin.md §19.2): the site's list, Save as section, the row chooser.
  const [saved, setSaved] = useState<SavedSectionRow[]>([]);
  const savedRef = useRef(saved);
  useEffect(() => {
    savedRef.current = saved;
  }, [saved]);
  const [saving, setSaving] = useState<CopiedThing | null>(null);
  const [rowChooser, setRowChooser] = useState<{
    listPath: string;
    at: number;
    label: string;
    saved: SavedSectionRow[];
    paste: boolean;
  } | null>(null);
  const refreshSaved = useCallback(() => {
    void listSavedSections(site.id)
      .then(setSaved)
      .catch(() => {});
  }, [site.id]);
  useEffect(refreshSaved, [refreshSaved]);
  const [tab, setTab] = useState<RightTab>('edit');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  /** The page check's list (studio-admin.md §32): before publishing, or asked for. */
  const [checklist, setChecklist] = useState<{
    checks: PageCheck[];
    mode: 'publish' | 'review';
  } | null>(null);
  const [preview, setPreview] = useState(initialPreview);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<PreviewBlock | null>(null);
  const [inPreview, setInPreview] = useState<ReadonlySet<string>>(new Set());
  const [device, setDevice] = useState<Device>('desktop');
  const [references, setReferences] = useState(initialReferences);
  const frame = useRef<HTMLIFrameElement>(null);
  // The canvas the preview sits in, measured for the Desktop frame's scale (desktopFit).
  // A callback ref: the canvas is mounted again after Form view, and must be watched again.
  const [stageSize, setStageSize] = useState<{ width: number; height: number } | null>(null);
  const stageObserver = useRef<ResizeObserver | null>(null);
  const stage = useCallback((element: HTMLDivElement | null) => {
    stageObserver.current?.disconnect();
    stageObserver.current = null;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setStageSize((size) =>
        size && size.width === width && size.height === height ? size : { width, height },
      );
    });
    observer.observe(element);
    stageObserver.current = observer;
  }, []);
  // Read by the preview's message handler, which is set up once.
  const selectedRef = useRef(selected);
  const inPreviewRef = useRef<ReadonlySet<string>>(new Set());
  const openPickerRef = useRef<(listPath: string, at: number) => void>(() => {});
  const openLinkRef = useRef<(href: string) => void>(() => {});
  const actionRef = useRef<(path: string, action: BlockAction) => void>(() => {});
  const toolsRef = useRef<BlockTools | null>(null);
  const origin = preview.ok ? preview.origin : null;

  const post = useCallback(
    (message: StudioMessage) => {
      if (origin) frame.current?.contentWindow?.postMessage(message, origin);
    },
    [origin],
  );

  // The preview is told things only once its bridge listens (its first "ready" after loading);
  // what comes before is sent then. After an add, move, duplicate or delete, the preview shows
  // the old positions until it re-renders the saved draft: paths mean different blocks there,
  // so selection and toolbar wait, and its own clicks are ignored, until it has.
  const frameReady = useRef(false);
  const refreshWaiting = useRef(false);
  const previewStale = useRef(false);
  /** A refresh was sent since the preview went stale: its next "ready" shows the new positions. */
  const refreshedSinceStale = useRef(false);
  const staleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    frameReady.current = false;
  }, [preview]);
  const resync = useRef<() => void>(() => {});
  const postToPage = useCallback(
    (message: StudioMessage) => {
      if (frameReady.current && !previewStale.current) post(message);
    },
    [post],
  );

  // Saved: the preview re-renders the draft on the server (studio.md §4.3).
  const refreshPreview = useCallback(() => {
    if (!frameReady.current) {
      refreshWaiting.current = true;
      return;
    }
    post({ source: 'adstia-studio', type: 'refresh' });
    if (previewStale.current) {
      refreshedSinceStale.current = true;
      // Its next "ready" shows the new positions; should none come, catch up anyway.
      clearTimeout(staleTimer.current);
      staleTimer.current = setTimeout(() => resync.current(), 4000);
    }
  }, [post]);
  useEffect(() => () => clearTimeout(staleTimer.current), []);
  const onSaved = useCallback(() => {
    setChanged(true);
    refreshPreview();
  }, [refreshPreview]);
  const draft = useDraft(docRef, initialDoc, onSaved);
  // An add, move, duplicate or delete: the preview is behind until its next re-render.
  const draftChangeList = draft.changeList;
  /** Rows moved: the preview's paths are behind until it re-renders (it is not used till then). */
  const markStale = useCallback(() => {
    previewStale.current = true;
    refreshedSinceStale.current = false;
    // Should the save not go through (offline), the preview is used again after a while.
    clearTimeout(staleTimer.current);
    staleTimer.current = setTimeout(() => resync.current(), 8000);
  }, []);
  const changeListStale = useCallback<typeof draftChangeList>(
    (...args) => {
      markStale();
      // An Undo offered before would put things back by the old positions: into another row.
      setNotice((notice) => (notice?.tone === 'undo' ? null : notice));
      draftChangeList(...args);
    },
    [draftChangeList, markStale],
  );
  const { lock, takeOver } = usePageLock(docRef, draft.status.status === 'locked', draft.resume);
  const doc = draft.values;

  const selection = useMemo(
    () => resolveSelection(schema, doc, selected) ?? pageSelection(schema, doc),
    [schema, doc, selected],
  );

  /** Selected in the studio (panel, breadcrumb, keyboard): show it in the preview too. */
  const select = useCallback(
    (path: string | null) => {
      setSelected(path);
      postToPage({ source: 'adstia-studio', type: 'select', path });
    },
    [postToPage],
  );

  /** The picker for the blocks list at `listPath`, adding at `at`. */
  const openPicker = useCallback(
    (listPath: string, at: number) => {
      const values = draft.current();
      const field = listFieldAt(schema, values, listPath);
      if (field?.type !== 'blocks') return;
      const named = blockLists(buildTree(schema, values)).find((list) => list.path === listPath);
      // Inside a block (a Page Section's Inner Section, an Article body's group): the page's
      // own sections are offered too, after that block, so any section can be added from there.
      const around = outerPlace(schema, values, listPath);
      const outerField = around ? listFieldAt(schema, values, around.list) : null;
      const row = around ? resolveSelection(schema, values, around.row) : null;
      const rowLabel = row?.crumbs.at(-1)?.label ?? 'this block';
      setPicker({
        lists: [
          {
            path: listPath,
            label: named?.label ?? fieldLabel(field),
            blocks: addableBlocks(field),
          },
        ],
        at,
        outer:
          around && outerField?.type === 'blocks'
            ? {
                path: around.list,
                label: `In ${fieldLabel(outerField)}, after ${rowLabel}`,
                blocks: addableBlocks(outerField),
                at: around.at,
              }
            : null,
      });
    },
    [schema, draft],
  );
  const offerUndo = useCallback(
    (text: string, undo: () => void) =>
      setNotice({ tone: 'undo', text, action: { label: 'Undo', run: undo } }),
    [],
  );
  const report = useCallback((text: string) => setNotice({ tone: 'error', text }), []);
  const inform = useCallback((text: string) => setNotice({ tone: 'success', text }), []);
  const pageName = useCallback(() => String(draft.current().name ?? 'Untitled'), [draft]);
  const openSave = useCallback((thing: CopiedThing) => setSaving(thing), []);
  const chooseRow = useCallback(
    (listPath: string, at: number, field: Parameters<typeof listShape>[0]) => {
      const rows = getIn(draft.current(), listPath);
      const length = Array.isArray(rows) ? rows.length : 0;
      const copied = readCopied();
      const paste =
        copied?.kind === 'row' &&
        !pasteProblem(schema, copied, { siteId: site.id, list: field, length });
      const fits = savedFor(savedRef.current, { type: 'array', shape: listShape(field) });
      if (!paste && !fits.length) return false;
      const label = field.labels?.singular ?? fieldLabel(field);
      setRowChooser({ listPath, at, label, saved: fits, paste });
      return true;
    },
    [draft, schema, site.id],
  );
  const lists = useListActions({
    schema,
    current: draft.current,
    changeList: changeListStale,
    setValue: draft.setValue,
    selected,
    select,
    openPicker,
    offerUndo,
    report,
    inform,
    siteId: site.id,
    pageName,
    openSave,
    chooseRow,
  });

  /**
   * The AI chat for one section (studio-ai.md §9), in the Edit panel: bound to the block it was
   * opened for. Another block's chat replaces it, asking first when a review is waiting.
   */
  const [sectionChat, setSectionChat] = useState<SectionChat | null>(null);
  const sectionPending = useRef(false);
  const onSectionPending = useCallback((pending: boolean) => {
    sectionPending.current = pending;
  }, []);
  // Read in callbacks (the preview's message handler is set up once).
  const sectionChatRef = useRef(sectionChat);
  useEffect(() => {
    sectionChatRef.current = sectionChat;
  }, [sectionChat]);
  const openSectionChat = useCallback(
    (opened: { path: string; label: string }) => {
      const chat = { ...opened, id: rowIdAt(draft.current(), opened.path) };
      setTab('edit');
      if (selectedRef.current !== chat.path) select(chat.path);
      const open = sectionChatRef.current;
      if (open?.path === chat.path) return;
      if (
        open &&
        sectionPending.current &&
        !window.confirm(
          `Close the AI chat for ${open.label}? Its proposed changes are not applied.`,
        )
      ) {
        return;
      }
      sectionPending.current = false;
      sectionChatRef.current = chat;
      setSectionChat(chat);
    },
    [select, draft],
  );
  const closeSectionChat = useCallback(() => {
    if (
      sectionPending.current &&
      !window.confirm('Close the AI chat? Its proposed changes are not applied.')
    ) {
      return;
    }
    sectionPending.current = false;
    setSectionChat(null);
  }, []);
  // The chat follows its block when rows move; it closes when the block is gone.
  const followed = sectionChat?.id
    ? rowPathById(doc, sectionChat.path, sectionChat.id)
    : (sectionChat?.path ?? null);
  if (sectionChat && followed !== sectionChat.path) {
    setSectionChat(followed ? { ...sectionChat, path: followed } : null);
  }

  // The clipboard, as it changes in this tab or another (studio-admin.md §24).
  const copiedText = useSyncExternalStore(onCopiedChange, copiedRaw, () => null);
  const copied = useMemo(() => parseCopied(copiedText), [copiedText]);

  /** The bar on the selected block in the preview (§24); the clipboard decides Paste. */
  const aiOn = Boolean(ai && (collection === 'pages' || collection === 'authors'));
  const tools = useMemo(
    () => {
      const bar = blockTools(schema, doc, selected, selection.crumbs, lists.pasteProblem);
      if (!bar || !aiOn) return bar;
      // ✨: the AI chat for this block (studio-ai.md §9), when it has texts to work on.
      const texts = collectTexts(schema, doc, bar.path, collection as 'pages' | 'authors', {
        max: 1,
      }).texts;
      return {
        ...bar,
        actions: {
          ...bar.actions,
          ai: texts.length
            ? (true as const)
            : 'No text the AI can edit here (text with links is not edited by AI yet)',
        },
      };
    },
    // pasteProblem reads the clipboard: copiedText makes Paste follow it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schema, doc, selected, selection.crumbs, lists.pasteProblem, copiedText, aiOn, collection],
  );
  const toolsKey = JSON.stringify(tools);
  useEffect(() => {
    toolsRef.current = tools;
    postToPage({ source: 'adstia-studio', type: 'tools', tools });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- toolsKey stands for tools
  }, [toolsKey, post]);

  /** A button of that bar: what the row's ⋯ menu would do. */
  const runAction = useCallback(
    (path: string, action: BlockAction) => {
      const current = toolsRef.current;
      if (!current || current.path !== path) return;
      if (action === 'parent') {
        const parent = selection.crumbs.at(-2);
        if (parent && current.parent !== null) select(parent.path);
        return;
      }
      if (current.actions[action] !== true) return;
      if (action === 'ai') {
        openSectionChat({ path, label: numbered(path, current.label) });
        return;
      }
      const inText = textBlockAt(path);
      if (inText) {
        const { field, id } = inText;
        if (action === 'up' || action === 'down')
          lists.text.move(field, id, action === 'up' ? -1 : 1);
        else if (action === 'duplicate') lists.text.duplicate(field, id);
        else if (action === 'copy') lists.text.copy(field, id);
        else if (action === 'save') lists.text.saveAs(field, id);
        else if (action === 'delete') lists.text.remove(field, id);
        return;
      }
      const row = rowOf(path);
      if (!row) return;
      const { list, index } = row;
      if (action === 'up') lists.move(list, index, index - 1);
      else if (action === 'down') lists.move(list, index, index + 1);
      else if (action === 'duplicate') lists.duplicate(list, index);
      else if (action === 'copy') lists.copy(list, index);
      else if (action === 'paste') lists.paste(list, index + 1);
      else if (action === 'save') lists.saveAs(list, index);
      else if (action === 'delete') lists.remove(list, index);
    },
    [lists, select, selection.crumbs, openSectionChat],
  );
  useEffect(() => {
    actionRef.current = runAction;
  }, [runAction]);

  /** A copy of a saved section at `at` of `listPath`, if it still fits there. */
  const insertSaved = async (listPath: string, at: number, row: SavedSectionRow) => {
    // The section loads first: rows moved meanwhile would make `listPath` another block's list.
    const along = rowIdsAlong(draft.current(), listPath);
    const result = await savedSectionThing(row.id).catch(() => null);
    if (!result?.ok) {
      return report(result?.message ?? UNREACHABLE);
    }
    const values = draft.current();
    if (rowIdsAlong(values, listPath) !== along) {
      return report(`“${row.name}” was not added: the page changed while it loaded. Add it again.`);
    }
    const field = listFieldAt(schema, values, listPath);
    const rows = getIn(values, listPath);
    const problem = field
      ? fitProblem(schema, result.thing, {
          list: field,
          length: Array.isArray(rows) ? rows.length : 0,
        })
      : 'Its list is no longer on the page.';
    if (problem) return report(`“${row.name}” cannot be added: ${problem}`);
    lists.place(listPath, at, result.thing, `“${row.name}”`);
  };

  /** Blocks (left rail): after the selected block, or choose a list (studio.md §8, M4). */
  const openBlocks = () => {
    const values = draft.current();
    const point = insertPointFor(schema, values, selected);
    if (point) return openPicker(point.list, point.at);
    setPicker({
      lists: blockLists(buildTree(schema, values)).map((list) => ({
        path: list.path,
        label: list.label,
        blocks: addableBlocks(listFieldAt(schema, values, list.path) ?? {}),
      })),
      at: null,
    });
  };
  const pick = (listPath: string, blockType: string) => {
    // No place chosen (the Blocks rail without a selection): the end of the chosen list.
    const at =
      picker?.outer && listPath === picker.outer.path
        ? picker.outer.at
        : (picker?.at ?? Number.MAX_SAFE_INTEGER);
    const onPick = picker?.onPick;
    setPicker(null);
    if (onPick) onPick(blockType);
    else lists.insertBlock(listPath, at, blockType);
  };
  /**
   * Paste document, from the picker: into its list when that takes Content Sections, else into
   * the page's own list around it (after the block the place is in).
   */
  const openPasteDocument = (listPath: string) => {
    if (!picker) return;
    const inner = picker.lists.find((list) => list.path === listPath);
    const outer = picker.outer;
    const place = inner?.blocks.includes('contentSection')
      ? { listPath, at: picker.at ?? Number.MAX_SAFE_INTEGER, where: inner.label }
      : outer?.blocks.includes('contentSection')
        ? { listPath: outer.path, at: outer.at, where: outer.label.replace(/^In /, '') }
        : null;
    setPicker(null);
    if (place) {
      setDocumentPlace({ ...place, along: rowIdsAlong(draft.current(), place.listPath) });
    }
  };
  const insertDocument = (contents: Data[], title: string | null, notes: string[]) => {
    const place = documentPlace;
    setDocumentPlace(null);
    if (!place) return;
    const values = draft.current();
    const field = listFieldAt(schema, values, place.listPath);
    if (!field || rowIdsAlong(values, place.listPath) !== place.along) {
      return report('The document was not added: the page changed meanwhile. Paste it again.');
    }
    const rows = contents.map((content): Data => ({
      ...newRow(schema, field, 'contentSection'),
      content,
      // A section under an H2 is listed in the table of contents, as the document's are.
      includeTableContent: sectionHeadingCount(content) > 0,
    }));
    // The title fills an empty Hero heading; Undo empties it again.
    const hero = title ? emptyHero(values) : null;
    if (hero && title) draft.setValue(`body.${hero.index}.heading`, title);
    const count = `${rows.length} Content ${rows.length === 1 ? 'Section' : 'Sections'}`;
    lists.placeRows(
      place.listPath,
      place.at,
      rows,
      [`Added ${count}${hero ? ' and the Hero heading' : ''}.`, ...notes].join(' '),
      hero
        ? () => {
            const body = draft.current().body;
            const at = Array.isArray(body)
              ? body.findIndex((block) => (block as Data)?.id === hero.id)
              : -1;
            if (at !== -1 && getIn(draft.current(), `body.${at}.heading`) === title) {
              draft.setValue(`body.${at}.heading`, hero.heading);
            }
          }
        : undefined,
    );
  };
  /** The picker for a text field's blocks; the text editor inserts the choice at its cursor. */
  const pickBlock = useCallback(
    (list: PickerList, onPick: (blockType: string) => void) =>
      setPicker({ lists: [list], at: null, onPick }),
    [],
  );

  // Messages from the preview: only from its origin and its window.
  useEffect(() => {
    if (!origin) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin || event.source !== frame.current?.contentWindow) return;
      const message = parsePreviewMessage(event.data);
      if (!message) return;
      if (message.type === 'ready') {
        if (message.pageId !== pageId) return;
        const first = !frameReady.current;
        frameReady.current = true;
        if (first && refreshWaiting.current) {
          // A save finished while the preview loaded: it may show the content from before, so
          // it is refreshed and treated as behind until that re-render.
          refreshWaiting.current = false;
          previewStale.current = true;
          refreshPreview();
        } else if (first || (previewStale.current && refreshedSinceStale.current)) {
          resync.current();
        }
        const paths = new Set(message.blocks.map((block) => block.path));
        // A block added a moment ago is on the page now: scroll to it and outline it.
        const wanted = selectedRef.current;
        if (wanted && paths.has(wanted) && !inPreviewRef.current.has(wanted)) {
          post({ source: 'adstia-studio', type: 'select', path: wanted });
        }
        inPreviewRef.current = paths;
        setInPreview(paths);
      } else if (message.type === 'hover') {
        setHovered(message.block);
      } else if (previewStale.current && message.type !== 'link') {
        // Its paths are from before the last add, move or delete: they would hit another block.
        return;
      } else if (message.type === 'link') {
        openLinkRef.current(message.href);
      } else if (message.type === 'action') {
        actionRef.current(message.path, message.action);
      } else if (message.type === 'insert') {
        // "+" above or below a block in the preview.
        const row = rowOf(message.path);
        if (row) openPickerRef.current(row.list, row.index + (message.where === 'after' ? 1 : 0));
      } else {
        // Selected in the preview: it is already outlined there.
        setSelected(message.block.path);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [origin, pageId, post, refreshPreview]);

  useEffect(() => {
    selectedRef.current = selected;
    openPickerRef.current = openPicker;
  }, [selected, openPicker]);

  // The preview caught up (loaded, or re-rendered after a structural change): it shows the
  // current selection and toolbar again.
  useEffect(() => {
    resync.current = () => {
      clearTimeout(staleTimer.current);
      previewStale.current = false;
      refreshedSinceStale.current = false;
      if (!frameReady.current) return;
      post({ source: 'adstia-studio', type: 'select', path: selectedRef.current });
      post({ source: 'adstia-studio', type: 'tools', tools: toolsRef.current });
    };
  }, [post]);

  // Preview tokens last 30 minutes: get a new address before this one stops working. A timer
  // does not count time asleep, so waking the tab (focus, visible) checks the clock too. A failed
  // request (offline, the CMS restarting) keeps the preview and tries again; only an answer
  // (signed out, page gone) replaces it.
  useEffect(() => {
    if (!preview.ok) return;
    const renewAt = (preview.exp - RENEW_BEFORE_SECONDS) * 1000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let renewing = false;
    let stopped = false;
    const renew = async () => {
      if (renewing || stopped) return;
      renewing = true;
      clearTimeout(timer);
      try {
        const next = await renewPreview(docRef);
        // Signed out: the preview says so and offers to sign in (in a new tab, so edits stay).
        if (!stopped) setPreview(next);
      } catch {
        if (!stopped) timer = setTimeout(() => void renew(), 30_000);
      } finally {
        renewing = false;
      }
    };
    const check = () => {
      if (document.visibilityState === 'visible' && Date.now() >= renewAt) void renew();
    };
    timer = setTimeout(() => void renew(), Math.max(0, renewAt - Date.now()));
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [preview, docRef]);

  // Escape selects the parent (as in Storyblok's breadcrumb).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      // In a field, a dialog or a menu, Escape belongs to it (it closes the dialog, not that and
      // the selection too).
      if (
        event.target instanceof Element &&
        event.target.closest(
          'input, textarea, select, [contenteditable="true"], dialog, [role="dialog"], [role="menu"]',
        )
      ) {
        return;
      }
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return;
      if (fullScreen) return setFullScreen(false);
      if (tab !== 'edit') return;
      const parent = selection.crumbs.at(-2);
      if (parent) select(parent.path);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selection, select, fullScreen, tab]);

  // Save now: the button, and ⌘S / Ctrl+S instead of the browser's "save page".
  const saveNow = useCallback(async () => {
    const saved = await draft.flush();
    if (!saved) setNotice({ tone: 'error', text: 'Not saved: see the message beside Save now.' });
  }, [draft]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void saveNow();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saveNow]);

  // Success notices go away by themselves; problems stay until dismissed.
  useEffect(() => {
    if (notice?.tone !== 'success' && notice?.tone !== 'undo') return;
    const timer = setTimeout(() => setNotice(null), notice.tone === 'undo' ? 10_000 : 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  /** Leaving the page (a studio link): save first, or ask (studio-admin.md §13). */
  const leave = async (href: string) => {
    const saved = await draft.flush();
    if (!saved && !window.confirm('Your latest changes are not saved. Leave without saving?')) {
      return;
    }
    router.push(href);
  };
  // The site's sidebar saves first too (studio-editor-in-content.md §3.2).
  useLeaveGuard((href) => void leave(href));

  /** The page check runs on pages and authors (site settings have no page to check). */
  const checkable = collection !== 'site-settings';

  /**
   * Publish or unpublish. Publishing checks the page first (studio-admin.md §32): problems or
   * warnings open the list, and "Publish anyway" comes back here `checked`. A check that cannot
   * run does not stop the publish.
   */
  const changeStatus = async (
    status: 'published' | 'draft',
    { checked = false }: { checked?: boolean } = {},
  ) => {
    setBusy(true);
    setNotice(null);
    const saved = await draft.flush();
    if (!saved) {
      setBusy(false);
      setNotice({
        tone: 'error',
        text: `Not ${status === 'published' ? 'published' : 'unpublished'}: the latest changes are not saved. See the message beside Save now.`,
      });
      return;
    }
    if (status === 'published' && checkable && !checked) {
      const result = await pageChecklist(docRef).catch(() => null);
      if (result?.ok && result.checks.some((check) => check.level !== 'tip')) {
        setBusy(false);
        setChecklist({ checks: result.checks, mode: 'publish' });
        return;
      }
    }
    // No save lands while publishing: it would be newer than what goes live, yet show as live.
    draft.holdSaves();
    const outcome = await setPageStatus(docRef, status).catch(
      () => ({ kind: 'unavailable' }) as const,
    );
    setBusy(false);
    // Changes typed meanwhile save now (after the 800 ms pause, so after the status below is
    // set): a publish then shows as changed, as it should.
    draft.releaseSaves();
    if (outcome.kind === 'saved') {
      const { path, _status, updatedAt } = outcome.doc;
      draft.updateMeta({ path, _status, updatedAt });
      draft.showErrors([]);
      setLive({ status: String(_status), path: typeof path === 'string' ? path : null });
      setChanged(false);
      refreshPreview();
      setNotice({
        tone: 'success',
        text:
          status === 'published'
            ? typeof path === 'string' && path
              ? `Published at ${path}.`
              : // Site settings have no address: they show on every page of the site.
                'Published: every page of the site now uses these settings.'
            : `Unpublished: the ${collection === 'authors' ? 'author page' : 'page'} is off the site.`,
      });
    } else if (outcome.kind === 'refused') {
      draft.showErrors(outcome.fieldErrors);
      // Show the first field to fix, wherever it is (Config, a block not selected), and what.
      const place = problemPlace(schema.pages, outcome.fieldErrors);
      if (place) {
        setTab(place.tab);
        if (place.tab === 'edit') select(place.select);
      }
      setNotice({
        tone: 'error',
        text: place ? `${outcome.message} ${place.summary}` : outcome.message,
      });
    } else if (outcome.kind === 'locked') {
      setNotice({ tone: 'error', text: 'Another editor has this: nothing was changed.' });
    } else if (outcome.kind === 'signed-out') {
      setNotice({ tone: 'error', text: 'Your session has ended.', signIn: true });
    } else {
      setNotice({ tone: 'error', text: UNREACHABLE });
    }
  };

  /** Check page…: the list on its own, from the latest saved changes. */
  const checkPage = async () => {
    setBusy(true);
    setNotice(null);
    const saved = await draft.flush();
    if (!saved) {
      setBusy(false);
      setNotice({
        tone: 'error',
        text: 'Not checked: the latest changes are not saved. See the message beside Save now.',
      });
      return;
    }
    const result = await pageChecklist(docRef).catch(() => ({ ok: false as const }));
    setBusy(false);
    if (result.ok) setChecklist({ checks: result.checks, mode: 'review' });
    else if ('signedOut' in result && result.signedOut) {
      setNotice({ tone: 'error', text: 'Your session has ended.', signIn: true });
    } else setNotice({ tone: 'error', text: 'The page could not be checked. Try again.' });
  };

  /** "Go to" in the list: its tab, its block or row, then the field itself. */
  const goToCheck = (check: PageCheck) => {
    setChecklist(null);
    const place = tabOf(schema.pages, check.path);
    setTab(place);
    if (place === 'edit') select(check.select);
    revealField(check.path);
  };

  const target = selection.target;
  const templateLabel =
    collection === 'authors'
      ? 'Author'
      : collection === 'site-settings'
        ? 'Site settings'
        : (pageTypeName ?? 'Page');
  const title =
    target.kind === 'page'
      ? templateLabel
      : target.kind === 'block'
        ? target.block.labels.singular
        : (selection.crumbs.at(-1)?.label ?? '');
  const state = live.status !== 'published' ? 'draft' : changed ? 'changed' : 'published';
  const draftPath = typeof draft.meta.path === 'string' ? draft.meta.path : null;
  const liveUrl =
    live.status === 'published' && site.domain && live.path !== null
      ? `https://${site.domain}${live.path}`
      : null;
  const folderPath =
    collection === 'authors' ? AUTHORS_FOLDER_PATH : folderOfPath(draftPath ?? live.path);
  const backHref = contentHref(site.slug, folderPath);
  /** Close: the list the page was opened from (this tab), or the page's folder (§3.2). */
  const close = () => {
    if (place) return void leave(place.closeHref);
    const list = window.sessionStorage.getItem(listKeyOf(site.slug));
    void leave(list?.startsWith(contentHref(site.slug, null)) ? list : backHref);
  };
  const trail = place
    ? place.crumbs
    : [{ name: 'Content', path: null }, ...folderCrumbs(folderPath, folders)].map((crumb) => ({
        name: crumb.name,
        href: contentHref(site.slug, crumb.path),
      }));
  // The page moved folder while open: the address follows, without a reload.
  const address =
    place || collection === 'site-settings'
      ? null
      : editorHref(site.slug, pageId, draftPath, collection);
  useEffect(() => {
    if (address && window.location.pathname !== address) {
      window.history.replaceState(null, '', address + window.location.search);
    }
  }, [address]);

  /**
   * A link clicked in the preview (studio.md §4.2): another page or author of the site opens in
   * the editor (after saving, as leaving always does); other sites open in a new tab. An address
   * with no page in Content (a quiz, a redirect) is offered in a new tab, as the site serves it.
   */
  const openLink = async (href: string) => {
    if (!origin) return;
    const to = linkDestination(href, { previewOrigin: origin, siteDomain: site.domain });
    if (!to) return;
    const newTab = () => {
      if (!window.open(to.url, '_blank', 'noopener,noreferrer')) {
        setNotice({ tone: 'error', text: `The browser blocked a new tab for ${to.url}.` });
      }
    };
    if (to.kind === 'external' || to.kind === 'file') return newTab();
    const found = await findPageAtPath(site.id, to.path);
    if (!found.ok) {
      setNotice(
        found.reason === 'signed-out'
          ? { tone: 'error', text: 'Your session has ended.', signIn: true }
          : { tone: 'error', text: UNREACHABLE },
      );
      return;
    }
    if (!found.page) {
      setNotice({
        tone: 'error',
        text: `No page in Content has the address ${to.path}.`,
        action: { label: 'Open in new tab', run: newTab },
      });
      return;
    }
    if (found.page.id === pageId && found.page.collection === collection) return;
    void leave(editorHref(site.slug, found.page.id, found.page.path, found.page.collection));
  };
  useEffect(() => {
    openLinkRef.current = (href) => void openLink(href);
  });
  // The selected block or array row: the panel header offers its row menu.
  const selectedRow = (() => {
    const row = target.path === null ? null : rowOf(target.path);
    const field = row && listFieldAt(schema, doc, row.list);
    const rows = row && (getIn(doc, row.list) as unknown[] | undefined);
    return row && field && Array.isArray(rows)
      ? { listPath: row.list, field, index: row.index, length: rows.length }
      : null;
  })();
  /** ✨ and the AI tab: pages and authors, when AI is on (studio-ai.md §5, §6). */
  const aiCollection =
    ai && (collection === 'pages' || collection === 'authors') ? collection : null;
  // The page type may keep Content Sections out of the page's own sections (§ page types).
  const bodyField = findField(schema.pages, 'body');
  const bodyTakesSections = Boolean(
    bodyField && addableBlocks(bodyField).includes('contentSection'),
  );
  const aiSectionPlace = sectionPlaceOf(doc, selected, bodyTakesSections);
  /** The AI tab's chosen changes, applied as edits with one Undo. */
  const applyAi = (changes: AiPageEditChange[], targets: Map<string, EditTarget>) => {
    const current = draft.current();
    const plan = planApply(
      schema,
      current,
      changes,
      targets,
      sectionPlaceOf(current, selected, bodyTakesSections),
    );
    if (plan.steps.length === 0) return plan;
    const before = new Map(plan.topKeys.map((key) => [key, current[key] ?? null]));
    for (const step of plan.steps) {
      if (step.kind === 'set') draft.setValue(step.path, step.value);
      else changeListStale(step.listPath, step.list, step.map);
    }
    // What AI left: Undo puts the fields back only if nobody changed them since (no edit lost).
    const applied = draft.current();
    const after = new Map(plan.topKeys.map((key) => [key, applied[key] ?? null]));
    const moved = plan.steps.some((step) => step.kind !== 'set');
    offerUndo(`Applied ${plan.applied} AI change${plan.applied === 1 ? '' : 's'}.`, () => {
      const now = draft.current();
      if ([...after].some(([key, value]) => (now[key] ?? null) !== value)) {
        setNotice({
          tone: 'error',
          text: 'Not undone: the page was edited after the AI changes. Use History to go back.',
        });
        return;
      }
      if (moved) {
        // Rows go back: the preview's paths and the selection's are behind.
        markStale();
        select(null);
      }
      for (const [key, value] of before) draft.setValue(key, value);
    });
    if (plan.firstSection) select(plan.firstSection);
    return plan;
  };
  const context: PanelContext = {
    schema,
    doc,
    siteId: typeof doc.site === 'number' ? doc.site : null,
    references,
    addReferences: (more) => setReferences((current) => ({ ...current, ...more })),
    select,
    setValue: draft.setValue,
    lists,
    pickBlock,
    touched: draft.touched,
    serverErrors: draft.serverErrorMap,
    ai: aiCollection
      ? {
          collection: aiCollection,
          id: pageId,
          page: () => pageSummary(draft.current(), templateLabel),
          place:
            selection.crumbs
              .slice(1)
              .map((crumb) => crumb.label)
              .join(' › ') || 'Page',
          offerUndo,
        }
      : null,
  };
  const width = DEVICES[device].width;
  const fit = width ? null : desktopFit(stageSize);

  const panelTitle =
    tab === 'edit'
      ? title
      : tab === 'info'
        ? 'Info'
        : tab === 'history'
          ? 'History'
          : tab === 'ai'
            ? 'AI'
            : 'Page settings';

  /** History: a version becomes the current draft, then the page is loaded again. */
  const restore = async (versionId: number) => {
    setBusy(true);
    setNotice(null);
    if (!(await draft.flush())) {
      setBusy(false);
      setNotice({
        tone: 'error',
        text: 'Not restored: the latest changes are not saved. See the message beside Save now.',
      });
      return;
    }
    // No save lands while restoring: it would write the old values over the restored version.
    draft.holdSaves();
    const result = await restorePageVersion(docRef, versionId).catch(unreachable);
    if (result.ok) {
      window.location.reload();
      return;
    }
    draft.releaseSaves();
    setBusy(false);
    setNotice({ tone: 'error', text: result.message });
  };

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-slate-900">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-surface px-3">
        <div className="min-w-0 flex-1">
          <nav aria-label="Where the page is" className="flex min-w-0 items-center gap-1 text-sm">
            {trail.map((crumb) => {
              const { href } = crumb;
              return (
                <span key={href} className="flex min-w-0 shrink items-center gap-1">
                  <a
                    href={href}
                    onClick={(event) => {
                      event.preventDefault();
                      void leave(href);
                    }}
                    className="truncate rounded px-1 py-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    {crumb.name}
                  </a>
                  <span aria-hidden className="text-slate-300">
                    /
                  </span>
                </span>
              );
            })}
            <h1 className="truncate px-1 font-semibold">
              {place?.title ?? String(doc.name ?? 'Untitled')}
            </h1>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-2xs font-semibold ${STATE_CHIP[state].tone}`}
            >
              {STATE_CHIP[state].label}
            </span>
          </nav>
          <p className="truncate px-1 text-xs text-slate-500">{draftPath ?? ''}</p>
        </div>
        <SaveStatus
          status={draft.status}
          errorCount={draft.serverErrors.length}
          retry={draft.retry}
        />
        <button
          type="button"
          onClick={() => void saveNow()}
          disabled={draft.status.status === 'idle' || draft.status.status === 'saved'}
          title="Save now (⌘S)"
          className="flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:border-slate-200 disabled:text-slate-400"
        >
          <Icon name="save" width={16} height={16} /> Save now
        </button>
        {(superAdmin || collection === 'site-settings') && (
          <a
            href={payloadFormHref(docRef)}
            onClick={(event) => {
              event.preventDefault();
              void leave(payloadFormHref(docRef));
            }}
            title="Open this in Payload's form (saves first)"
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
          >
            <Icon name="form" width={14} height={14} /> Edit as form
          </a>
        )}
        {preview.ok && (
          <a
            href={preview.url}
            target="_blank"
            rel="noopener noreferrer"
            title="Open the preview in a new tab"
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
          >
            Preview <Icon name="external" width={14} height={14} />
          </a>
        )}
        {liveUrl && (
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="The page on the site"
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
          >
            View live <Icon name="external" width={14} height={14} />
          </a>
        )}
        <PublishMenu
          doc={docRef}
          // Payload schedules pages and authors only; site settings stay published.
          canSchedule={collection !== 'site-settings'}
          canUnpublish={collection !== 'site-settings'}
          live={live.status === 'published'}
          changed={changed}
          busy={busy}
          onPublish={() => void changeStatus('published')}
          onUnpublish={() => changeStatus('draft')}
          onCheck={checkable ? () => void checkPage() : undefined}
        />
        <button
          type="button"
          onClick={close}
          title="Close: back to the list"
          aria-label="Close"
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <Icon name="close" width={18} height={18} />
        </button>
      </header>

      {lock.state === 'other' && <LockDialog lock={lock} onTakeOver={takeOver} onBack={close} />}
      {draft.recovered && (
        <div
          role="alert"
          className="flex items-center gap-3 bg-amber-50 px-4 py-2 text-sm text-amber-900"
        >
          <span className="flex-1">
            Changes made at {new Date(draft.recovered.at).toLocaleString('en-GB')} were not saved.
            They were kept in this browser.
            {draft.recovered.savedSince &&
              ' The page has been saved since (maybe by another editor): restoring them replaces what is in those fields now.'}
          </span>
          <button
            type="button"
            onClick={() => {
              // The whole page is replaced: the preview's paths and the selection's are behind.
              markStale();
              select(null);
              draft.restoreRecovered();
            }}
            className="rounded-md border border-current px-2.5 py-0.5 font-semibold hover:bg-surface/60"
          >
            Restore them
          </button>
          <button
            type="button"
            onClick={draft.discardRecovered}
            className="rounded-md px-2.5 py-0.5 hover:bg-surface/60"
          >
            Discard
          </button>
        </div>
      )}
      {notice && (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-3 px-4 py-2 text-sm ${NOTICE_TONE[notice.tone]}`}
        >
          <span className="flex-1">
            {notice.text}
            {notice.signIn && (
              <>
                {' '}
                <a
                  href="/admin/login"
                  target="_blank"
                  rel="noopener"
                  className="font-semibold underline"
                >
                  Sign in in a new tab
                </a>
                , then try again.
              </>
            )}
          </span>
          {notice.action && (
            <button
              type="button"
              onClick={() => {
                notice.action!.run();
                setNotice(null);
              }}
              className="rounded-md border border-current px-2.5 py-0.5 text-sm font-semibold hover:bg-surface/60"
            >
              {notice.action.label}
            </button>
          )}
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setNotice(null)}
            className={button({ variant: 'ghost', size: 'xs', icon: true })}
          >
            <Icon name="close" width={16} height={16} />
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {!fullScreen && (
          <nav
            aria-label="Editor tools"
            className="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-slate-200 bg-surface py-3"
          >
            {!formOnly && (
              <RailButton
                icon="form"
                label="Form"
                hint="Fields only, without the preview"
                pressed={view === 'form'}
                onClick={() => setView((current) => (current === 'form' ? 'preview' : 'form'))}
              />
            )}
            <RailButton
              icon="layers"
              label="Layers"
              hint="The page’s blocks and rows"
              pressed={drawer === 'layers'}
              onClick={() => setDrawer((open) => (open === 'layers' ? null : 'layers'))}
            />
            <RailButton
              icon="blocks"
              label="Blocks"
              hint="Add a block after the selected one"
              pressed={picker !== null}
              onClick={openBlocks}
            />
            <RailButton
              icon="content"
              label="Content"
              hint="Open another page"
              pressed={drawer === 'content'}
              onClick={() => setDrawer((open) => (open === 'content' ? null : 'content'))}
            />
            <div className="mt-auto flex flex-col items-center gap-2">
              <div className="relative">
                <RailButton
                  icon="keyboard"
                  label="Keys"
                  hint="Keyboard shortcuts"
                  pressed={shortcuts}
                  onClick={() => setShortcuts((open) => !open)}
                />
                {shortcuts && (
                  <div
                    role="dialog"
                    aria-label="Keyboard shortcuts"
                    className="absolute bottom-0 left-12 z-30 w-64 rounded-lg border border-slate-200 bg-surface p-3 text-sm shadow-lg"
                  >
                    <dl className="space-y-2">
                      {SHORTCUTS.map(([keys, what]) => (
                        <div key={keys} className="flex justify-between gap-3">
                          <dt className="text-slate-600">{what}</dt>
                          <dd>
                            <kbd className="rounded border border-slate-300 bg-slate-50 px-1.5 text-xs">
                              {keys}
                            </kbd>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            </div>
          </nav>
        )}

        {drawer === 'content' && !fullScreen && (
          <ContentDrawer
            siteId={site.id}
            pageId={pageId}
            onOpen={(id, path) => void leave(editorHref(site.slug, id, path))}
            onClose={() => setDrawer(null)}
          />
        )}
        {drawer === 'layers' && !fullScreen && (
          <LayersPanel
            schema={schema}
            doc={doc}
            selected={selected}
            select={select}
            lists={lists}
            onClose={() => setDrawer(null)}
          />
        )}
        {saving && (
          <SaveSectionDialog
            schema={schema}
            siteId={site.id}
            thing={saving}
            onClose={() => setSaving(null)}
            onSaved={(name) => {
              setSaving(null);
              inform(`Saved “${name}”. Add it from + on any page, under Saved sections.`);
              refreshSaved();
            }}
          />
        )}
        {rowChooser && (
          <RowChooser
            label={rowChooser.label}
            saved={rowChooser.saved}
            paste={
              rowChooser.paste
                ? {
                    from: readCopied()?.from ?? 'another page',
                    run: () => {
                      setRowChooser(null);
                      lists.paste(rowChooser.listPath, rowChooser.at);
                    },
                  }
                : null
            }
            onBlank={() => {
              setRowChooser(null);
              lists.insertBlank(rowChooser.listPath, rowChooser.at);
            }}
            onSaved={(row) => {
              setRowChooser(null);
              void insertSaved(rowChooser.listPath, rowChooser.at, row);
            }}
            onClose={() => setRowChooser(null)}
          />
        )}
        {checklist && (
          <ChecklistDialog
            checks={checklist.checks}
            mode={checklist.mode}
            canPublish={!(live.status === 'published' && !changed)}
            busy={busy}
            onGoTo={goToCheck}
            onPublish={() => {
              setChecklist(null);
              void changeStatus('published', { checked: true });
            }}
            onClose={() => setChecklist(null)}
          />
        )}
        {picker && (
          <BlockPicker
            schema={schema}
            lists={picker.lists}
            outer={picker.onPick ? null : picker.outer}
            onPick={pick}
            pasteDocument={picker.onPick ? undefined : openPasteDocument}
            saved={
              // Blocks fields only, like Paste: a text field's picker makes new blocks.
              picker.onPick
                ? undefined
                : {
                    rows: saved,
                    pick: (listPath, row) => {
                      const at = picker.at ?? Number.MAX_SAFE_INTEGER;
                      setPicker(null);
                      void insertSaved(listPath, at, row);
                    },
                  }
            }
            paste={
              // Blocks fields only: a text field's picker inserts at its cursor (§18).
              picker.onPick
                ? undefined
                : {
                    problem: lists.pasteProblem,
                    run: (listPath) => {
                      const at = picker.at ?? Number.MAX_SAFE_INTEGER;
                      setPicker(null);
                      lists.paste(listPath, at);
                    },
                  }
            }
            onClose={() => setPicker(null)}
          />
        )}

        {documentPlace && (
          <PasteDocument
            where={documentPlace.where}
            siteId={site.id}
            heroEmpty={emptyHero(draft.current()) !== null}
            onInsert={insertDocument}
            onClose={() => setDocumentPlace(null)}
          />
        )}

        {view === 'preview' && (
          <section aria-label="Preview" className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-11 shrink-0 items-center gap-3 border-b border-slate-200 bg-surface px-3">
              <div
                role="radiogroup"
                aria-label="Device"
                className="flex rounded-md border border-slate-200 p-0.5"
              >
                {(Object.keys(DEVICES) as Device[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={device === key}
                    onClick={() => setDevice(key)}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${
                      device === key
                        ? 'bg-strong text-on-strong'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {DEVICES[key].label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-pressed={fullScreen}
                onClick={() => setFullScreen((current) => !current)}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                <Icon name={fullScreen ? 'collapse' : 'expand'} width={16} height={16} />
                {fullScreen ? 'Exit full screen' : 'Full screen'}
              </button>
              <p className="min-w-0 flex-1 truncate text-right text-xs text-slate-500">
                {liveUrl ? (
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    {liveUrl}
                  </a>
                ) : (
                  <>
                    Not on the site yet · {site.domain ?? ''}
                    {draftPath ?? ''}
                  </>
                )}
              </p>
            </div>
            {copied && (
              <ClipboardBar
                label={copiedLabel(schema, copied)}
                from={copied.from}
                paste={
                  tools?.actions.paste === true
                    ? { label: tools.label, run: () => runAction(tools.path, 'paste') }
                    : typeof tools?.actions.paste === 'string'
                      ? { label: tools.label, problem: tools.actions.paste }
                      : null
                }
                onClear={clearCopied}
              />
            )}
            <div ref={stage} className="flex min-h-0 flex-1 justify-center overflow-auto p-4">
              {preview.ok ? (
                <div className="shrink-0" style={fit ? fit.box : { display: 'contents' }}>
                  <iframe
                    ref={frame}
                    key={preview.url}
                    src={preview.url}
                    title="Page preview"
                    // Scripts run (the page and its click-to-edit bridge); the preview cannot
                    // navigate the studio, open windows or submit forms.
                    sandbox="allow-scripts allow-same-origin"
                    className="h-full rounded-md border border-slate-200 bg-surface shadow-sm transition-[width]"
                    style={
                      fit
                        ? {
                            width: `${fit.width}px`,
                            height: `${fit.height}px`,
                            transform: `scale(${fit.scale})`,
                            transformOrigin: '0 0',
                          }
                        : { width: width ? `${width}px` : '100%' }
                    }
                  />
                </div>
              ) : (
                <p role="alert" className="m-auto max-w-md text-center text-sm text-slate-600">
                  {PREVIEW_PROBLEMS[preview.reason]}
                  {preview.reason === 'signed-out' && (
                    <>
                      {' '}
                      <a
                        className="text-teal-700 underline"
                        href={`/admin/login?redirect=${encodeURIComponent(address ?? '')}`}
                        target="_blank"
                        rel="noopener"
                      >
                        Sign in
                      </a>
                    </>
                  )}
                </p>
              )}
            </div>
          </section>
        )}

        {!fullScreen && (
          <aside
            aria-label={panelTitle}
            className={`flex shrink-0 flex-col border-l border-slate-200 bg-surface ${
              view === 'form' ? 'min-w-0 flex-1' : 'w-[420px]'
            }`}
          >
            <div className={view === 'form' ? 'mx-auto w-full max-w-3xl' : ''}>
              <div className="border-b border-slate-200 px-4 py-3">
                {tab === 'edit' && (
                  <Breadcrumb
                    // A document without a name (the site settings) starts with its title.
                    crumbs={
                      place
                        ? selection.crumbs.map((crumb, index) =>
                            index === 0 ? { ...crumb, label: place.title } : crumb,
                          )
                        : selection.crumbs
                    }
                    select={select}
                  />
                )}
                <div className={`flex items-center gap-2 ${tab === 'edit' ? 'mt-2' : ''}`}>
                  <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{panelTitle}</h2>
                  {tab === 'edit' && selectedRow && (
                    <RowMenu actions={lists} place={selectedRow} label={panelTitle} />
                  )}
                </div>
                {tab === 'edit' &&
                  aiCollection &&
                  target.path !== null &&
                  tools?.path === target.path &&
                  tools.actions.ai !== undefined &&
                  sectionChat?.path !== target.path && (
                    <button
                      type="button"
                      onClick={() =>
                        openSectionChat({
                          path: target.path!,
                          label: numbered(target.path!, tools.label),
                        })
                      }
                      disabled={tools.actions.ai !== true}
                      title={
                        tools.actions.ai === true
                          ? 'Ask AI to change the texts of this section only'
                          : String(tools.actions.ai)
                      }
                      className={cx(AI_SOFT, 'mt-2 px-2.5 py-1 text-xs')}
                    >
                      <AiIcon width={14} height={14} /> AI for this section
                    </button>
                  )}
                {tab === 'edit' &&
                  target.path !== null &&
                  !inPreview.has(target.path) &&
                  inPreview.size > 0 && (
                    <p className="mt-1 text-xs text-slate-500">
                      Not shown on the page as it is now.
                    </p>
                  )}
                {tab === 'edit' && (
                  <p className="mt-1 h-4 truncate text-xs text-slate-400" aria-live="polite">
                    {hovered && hovered.path !== selected
                      ? `Hovering: ${hovered.kind === 'block' ? blockLabel(schema, hovered.name) : hovered.name}`
                      : ''}
                  </p>
                )}
                {tab === 'config' && (
                  <p className="mt-1 text-xs text-slate-500">
                    {collection === 'site-settings'
                      ? 'Publishing: always the site settings’ own.'
                      : collection === 'authors'
                        ? 'Address and publishing: always the author’s own.'
                        : 'Template, address and publishing: always the page’s own.'}
                  </p>
                )}
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className={`p-4 ${view === 'form' ? 'mx-auto w-full max-w-3xl' : ''}`}>
                {aiCollection && sectionChat && (
                  // Kept while another tab is open, like the AI tab.
                  <div
                    hidden={tab !== 'edit'}
                    data-testid="ai-section-chat"
                    className="mb-4 rounded-lg border border-teal-200 bg-teal-50/40 p-3"
                  >
                    {sectionChat.path !== target.path && (
                      <p className="mb-2 text-xs text-slate-600">
                        Not the selected block.{' '}
                        <button
                          type="button"
                          onClick={() => select(sectionChat.path)}
                          className="font-semibold text-teal-800 underline"
                        >
                          Show {sectionChat.label}
                        </button>
                      </p>
                    )}
                    <AiTab
                      key={sectionChat.id ?? sectionChat.path}
                      section={sectionChat}
                      selection={null}
                      collectTexts={(scope) =>
                        collectTexts(schema, draft.current(), scope, aiCollection)
                      }
                      page={() => pageSummary(draft.current(), templateLabel)}
                      canAddSections={false}
                      sectionPlace=""
                      onApply={applyAi}
                      doc={{ collection: aiCollection, id: pageId }}
                      onClose={closeSectionChat}
                      onPending={onSectionPending}
                    />
                  </div>
                )}
                {tab === 'edit' && <FieldsPanel context={context} target={target} />}
                {tab === 'config' && (
                  <FieldsPanel
                    context={context}
                    target={pageSelection(schema, doc).target}
                    part="settings"
                  />
                )}
                {tab === 'history' && (
                  <HistoryPanel
                    doc={docRef}
                    updatedAt={draft.meta.updatedAt}
                    busy={busy}
                    onRestore={restore}
                  />
                )}
                {aiCollection && (
                  // Kept while another tab is open: a review is not lost by a look at Edit.
                  <div hidden={tab !== 'ai'}>
                    <AiTab
                      selection={
                        target.path !== null
                          ? {
                              path: target.path,
                              // Which one: "Content Section 2".
                              label: selectedRow ? `${title} ${selectedRow.index + 1}` : title,
                            }
                          : null
                      }
                      collectTexts={(scope) =>
                        collectTexts(schema, draft.current(), scope, aiCollection)
                      }
                      page={() => pageSummary(draft.current(), templateLabel)}
                      canAddSections={
                        aiCollection === 'pages' &&
                        articleSectionsOf(schema).ok &&
                        aiSectionPlace.kind !== 'none'
                      }
                      sectionPlace={
                        aiSectionPlace.kind === 'list' && aiSectionPlace.after
                          ? `after ${aiSectionPlace.after}`
                          : 'at the end'
                      }
                      onApply={applyAi}
                      doc={{ collection: aiCollection, id: pageId }}
                      canAttach={aiAttach}
                    />
                  </div>
                )}
                {tab === 'info' && (
                  <InfoPanel
                    siteId={site.id}
                    doc={docRef}
                    template={templateLabel}
                    status={STATE_CHIP[state].label}
                    draftPath={draftPath}
                    updatedAt={draft.meta.updatedAt}
                  />
                )}
              </div>
            </div>
          </aside>
        )}

        {!fullScreen && (
          <nav
            aria-label="Panels"
            role="tablist"
            aria-orientation="vertical"
            className="flex w-14 shrink-0 flex-col items-center gap-1 border-l border-slate-200 bg-surface py-3"
          >
            {(aiCollection ? [...RIGHT_TABS, AI_TAB] : RIGHT_TABS).map((entry) => (
              <RailButton
                key={entry.key}
                icon={entry.icon}
                label={entry.label}
                role="tab"
                pressed={tab === entry.key}
                onClick={() => setTab(entry.key)}
              />
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}

interface Notice {
  /** undo: a deletion, with Undo for 10 s. */
  tone: 'success' | 'error' | 'undo';
  text: string;
  signIn?: boolean;
  action?: { label: string; run: () => void };
}

const NOTICE_TONE: Record<Notice['tone'], string> = {
  success: 'bg-emerald-50 text-emerald-800',
  error: 'bg-red-50 text-red-800',
  undo: 'bg-strong text-on-strong',
};

const STATE_CHIP = {
  published: { label: 'Published', tone: 'bg-emerald-50 text-emerald-700' },
  changed: { label: 'Changed', tone: 'bg-amber-50 text-amber-800' },
  draft: { label: 'Draft', tone: 'bg-slate-100 text-slate-700' },
} as const;

type RightTab = 'edit' | 'info' | 'history' | 'config' | 'ai';

/** The AI chat for one section: its block's path, label and row id (to follow it). */
interface SectionChat {
  path: string;
  label: string;
  id: string | null;
}

const RIGHT_TABS: { key: RightTab; label: string; icon: IconName }[] = [
  { key: 'edit', label: 'Edit', icon: 'pencil' },
  { key: 'info', label: 'Info', icon: 'info' },
  { key: 'history', label: 'History', icon: 'history' },
  { key: 'config', label: 'Config', icon: 'settings' },
];

/** The AI tab (studio-ai.md §6), after Config when AI is on. */
const AI_TAB: { key: RightTab; label: string; icon: IconName } = {
  key: 'ai',
  label: 'AI',
  icon: 'sparkles',
};

const SHORTCUTS: [string, string][] = [
  ['Esc', 'Select the parent'],
  ['⌘ S', 'Save now'],
  ['⌥ ↑ / ⌥ ↓', 'Move the focused row'],
  ['⌘ D', 'Duplicate the focused row'],
  ['⌘ C / ⌘ V', 'Copy the focused block / paste after it (any page of the site)'],
  ['⌘ J', 'AI for the focused text field (when AI is on)'],
  ['⌫', 'Delete the focused row'],
];

/** The page's first Hero (or Home Hero) in its sections, when its heading is empty. */
function emptyHero(values: Data): { index: number; id: unknown; heading: unknown } | null {
  const body = Array.isArray(values.body) ? (values.body as Data[]) : [];
  const index = body.findIndex(
    (block) => block?.blockType === 'hero' || block?.blockType === 'homeHeroSection',
  );
  const hero = body[index];
  if (!hero || (typeof hero.heading === 'string' && hero.heading.trim())) return null;
  return { index, id: hero.id, heading: hero.heading };
}

/** What ✨ is told about the page (studio-ai.md §5): a summary, never the whole page. */
function pageSummary(values: Data, type: string) {
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  // A page with sections shows its first hero block; its old `heroSection` is hidden there.
  const body = Array.isArray(values.body) ? (values.body as Data[]) : [];
  const hero = body.length
    ? body.find((block) => block?.blockType === 'hero' || block?.blockType === 'homeHeroSection')
    : values.heroSection;
  const heroOf = (key: string) =>
    typeof hero === 'object' && hero !== null ? text((hero as Data)[key]) : '';
  return {
    name: text(values.name),
    type,
    heading: heroOf('heading'),
    description: text(values.metaDescription) || heroOf('subheading'),
  };
}

function RailButton({
  icon,
  label,
  hint,
  pressed,
  onClick,
  role,
}: {
  icon: IconName;
  label: string;
  /** Tooltip, when the label alone does not say enough. */
  hint?: string;
  pressed: boolean;
  onClick: () => void;
  role?: 'tab';
}) {
  const state = role === 'tab' ? { 'aria-selected': pressed } : { 'aria-pressed': pressed };
  return (
    <button
      type="button"
      role={role}
      {...state}
      title={hint ?? label}
      onClick={onClick}
      className={`flex w-11 flex-col items-center gap-0.5 rounded-md py-1.5 text-2xs font-medium ${
        pressed
          ? 'bg-teal-50 text-teal-800'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
      }`}
    >
      {icon === 'sparkles' ? (
        <AiIcon width={18} height={18} />
      ) : (
        <Icon name={icon} width={18} height={18} />
      )}
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}

/**
 * What is in the clipboard (studio-admin.md §24), above the preview: Paste after the selected
 * block when it fits there, and Clear.
 */
function ClipboardBar({
  label,
  from,
  paste,
  onClear,
}: {
  label: string;
  from: string;
  paste: { label: string; run?: () => void; problem?: string } | null;
  onClear: () => void;
}) {
  return (
    <div
      role="status"
      aria-label="Clipboard"
      className="flex h-9 shrink-0 items-center gap-2 border-b border-teal-100 bg-teal-50 px-3 text-xs text-teal-950"
    >
      <Icon name="clipboard" width={16} height={16} className="shrink-0 text-teal-700" />
      <span className="min-w-0 flex-1 truncate">
        Copied: <b className="font-semibold">{label}</b>
        {from && <span className="text-teal-800/80"> · from {from}</span>}
      </span>
      {paste ? (
        <button
          type="button"
          disabled={!paste.run}
          title={paste.problem}
          onClick={paste.run}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-brand px-2.5 py-1 font-semibold text-white hover:bg-brand-hover disabled:bg-slate-300 disabled:text-slate-600"
        >
          <Icon name="clipboard" width={14} height={14} />
          Paste after {paste.label}
        </button>
      ) : (
        <span className="shrink-0 text-teal-800/80">Select a block to paste after it</span>
      )}
      <button
        type="button"
        onClick={onClear}
        className="shrink-0 rounded-md px-2 py-1 font-medium text-teal-900 hover:bg-teal-100"
      >
        Clear
      </button>
    </div>
  );
}
