'use client';

import {
  parsePreviewMessage,
  type PreviewBlock,
  type StudioMessage,
  type StudioSchema,
} from '@adstia/sdk';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { logout, renewPreview } from '@/app/actions';
import { RENEW_BEFORE_SECONDS, type PreviewResult } from '@/lib/preview';
import type { References } from '@/lib/references';
import { blockLabel, pageSelection, resolveSelection } from '@/lib/selection';

import { Breadcrumb } from './Breadcrumb';
import { FieldsPanel } from './FieldsPanel';
import type { PanelContext } from './panel';
import { SaveStatus } from './SaveStatus';
import { useDraft } from './useDraft';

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
  schema,
  preview: initialPreview,
  references: initialReferences,
  user,
}: {
  pageId: number;
  site: { slug: string; name: string };
  doc: Data;
  schema: StudioSchema;
  preview: PreviewResult;
  references: References;
  user: { email: string; name?: string | null };
}) {
  const [preview, setPreview] = useState(initialPreview);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<PreviewBlock | null>(null);
  const [inPreview, setInPreview] = useState<ReadonlySet<string>>(new Set());
  const [device, setDevice] = useState<Device>('desktop');
  const [references, setReferences] = useState(initialReferences);
  const frame = useRef<HTMLIFrameElement>(null);
  const origin = preview.ok ? preview.origin : null;

  const post = useCallback(
    (message: StudioMessage) => {
      if (origin) frame.current?.contentWindow?.postMessage(message, origin);
    },
    [origin],
  );

  // Saved: the preview re-renders the draft on the server (studio.md §4.3).
  const refreshPreview = useCallback(
    () => post({ source: 'adstia-studio', type: 'refresh' }),
    [post],
  );
  const draft = useDraft(pageId, initialDoc, refreshPreview);
  const doc = draft.values;

  const selection = useMemo(
    () => resolveSelection(schema, doc, selected) ?? pageSelection(schema, doc),
    [schema, doc, selected],
  );

  /** Selected in the studio (panel, breadcrumb, keyboard): show it in the preview too. */
  const select = useCallback(
    (path: string | null) => {
      setSelected(path);
      post({ source: 'adstia-studio', type: 'select', path });
    },
    [post],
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
        setInPreview(new Set(message.blocks.map((block) => block.path)));
      } else if (message.type === 'hover') {
        setHovered(message.block);
      } else {
        // Selected in the preview: it is already outlined there.
        setSelected(message.block.path);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [origin, pageId]);

  // A reloaded preview (renewed token) shows the current selection again.
  const onFrameLoad = () => {
    if (selected) post({ source: 'adstia-studio', type: 'select', path: selected });
  };

  // Preview tokens last 30 minutes: get a new address before this one stops working.
  useEffect(() => {
    if (!preview.ok) return;
    const wait = Math.max(0, (preview.exp - RENEW_BEFORE_SECONDS) * 1000 - Date.now());
    const timer = setTimeout(async () => {
      const next = await renewPreview(pageId).catch(
        () => ({ ok: false, reason: 'not-found' }) as const,
      );
      // Signed out: the preview says so and offers to sign in (in a new tab, so edits stay).
      setPreview(next);
    }, wait);
    return () => clearTimeout(timer);
  }, [preview, pageId]);

  // Escape selects the parent (as in Storyblok's breadcrumb).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      // In a field, Escape belongs to the field.
      if (event.target instanceof Element && event.target.closest('input, textarea, select')) {
        return;
      }
      const parent = selection.crumbs.at(-2);
      if (parent) select(parent.path);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selection, select]);

  const target = selection.target;
  const title =
    target.kind === 'page'
      ? 'Page'
      : target.kind === 'block'
        ? target.block.labels.singular
        : (selection.crumbs.at(-1)?.label ?? '');
  const status = draft.meta._status === 'published' ? 'Published' : 'Draft';
  const context: PanelContext = {
    schema,
    doc,
    siteId: typeof doc.site === 'number' ? doc.site : null,
    references,
    addReferences: (more) => setReferences((current) => ({ ...current, ...more })),
    select,
    setValue: draft.setValue,
    touched: draft.touched,
    serverErrors: draft.serverErrorMap,
  };
  const width = DEVICES[device].width;

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-slate-900">
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-4">
        <Link
          href={`/sites/${site.slug}`}
          className="text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          ← {site.name}
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-semibold">{String(doc.name ?? 'Untitled')}</h1>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                status === 'Published'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {status}
            </span>
          </div>
          <p className="truncate text-xs text-slate-500">{String(draft.meta.path ?? '')}</p>
        </div>
        <SaveStatus
          status={draft.status}
          errorCount={draft.serverErrors.length}
          retry={draft.retry}
        />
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
                device === key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {DEVICES[key].label}
            </button>
          ))}
        </div>
        <form action={logout} className="flex items-center gap-3">
          <span className="hidden text-xs text-slate-500 md:inline">{user.name || user.email}</span>
          <button type="submit" className="text-xs font-medium text-slate-500 hover:text-slate-900">
            Sign out
          </button>
        </form>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 justify-center overflow-auto p-4">
          {preview.ok ? (
            <iframe
              ref={frame}
              key={preview.url}
              src={preview.url}
              title="Page preview"
              onLoad={onFrameLoad}
              // Scripts run (the page and its click-to-edit bridge); the preview cannot navigate
              // the studio, open windows or submit forms.
              sandbox="allow-scripts allow-same-origin"
              className="h-full rounded-md border border-slate-200 bg-white shadow-sm transition-[width]"
              style={{ width: width ? `${width}px` : '100%' }}
            />
          ) : (
            <p role="alert" className="m-auto max-w-md text-center text-sm text-slate-600">
              {PREVIEW_PROBLEMS[preview.reason]}
              {preview.reason === 'signed-out' && (
                <>
                  {' '}
                  <a
                    className="text-teal-700 underline"
                    href={`/login?next=/sites/${site.slug}/pages/${pageId}`}
                    target="_blank"
                    rel="noopener"
                  >
                    Sign in
                  </a>
                </>
              )}
            </p>
          )}
        </main>

        <aside className="flex w-[420px] shrink-0 flex-col border-l border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 py-3">
            <Breadcrumb crumbs={selection.crumbs} select={select} />
            <div className="mt-2 flex items-center gap-2">
              <h2 className="text-base font-semibold">{title}</h2>
            </div>
            {target.path !== null && !inPreview.has(target.path) && inPreview.size > 0 && (
              <p className="mt-1 text-xs text-slate-500">Not shown on the page as it is now.</p>
            )}
            <p className="mt-1 h-4 truncate text-xs text-slate-400" aria-live="polite">
              {hovered && hovered.path !== selected
                ? `Hovering: ${hovered.kind === 'block' ? blockLabel(schema, hovered.name) : hovered.name}`
                : ''}
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <FieldsPanel context={context} target={target} />
          </div>
        </aside>
      </div>
    </div>
  );
}
