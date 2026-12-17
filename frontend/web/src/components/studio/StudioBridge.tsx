'use client';

import {
  parseStudioMessage,
  PREVIEW_PARAM,
  type BlockAction,
  type BlockTools,
  type PreviewBlock,
  type PreviewMessage,
} from '@adstia/sdk';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/**
 * The preview side of click-to-edit (studio.md §4.2), rendered only in a studio preview.
 *
 * - Hovering a block outlines it and shows its name; clicking selects it and tells the studio.
 * - Clicking a link asks the studio to open it: another page of the site in the editor, any
 *   other site in a new tab (as in Storyblok's visual editor). Anchors on this page scroll.
 * - The studio selects blocks (from its tree or breadcrumb) and asks for a refresh after saving.
 * - The selected block carries a bar (studio-admin.md §24): its parent, move, duplicate, and a
 *   ⋯ menu (copy, paste, save, delete). The studio says what it offers and does the work.
 * - Messages go only to the studio's origin, and only the studio's origin is listened to.
 */
export function StudioBridge({ studioOrigin, pageId }: { studioOrigin: string; pageId: number }) {
  const router = useRouter();
  const [hovered, setHovered] = useState<Element | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [tools, setTools] = useState<BlockTools | null>(null);
  const [, setFrame] = useState(0);
  const lastHover = useRef<string | null>(null);

  useEffect(() => {
    const post = (message: PreviewMessage) => {
      if (window.parent !== window) window.parent.postMessage(message, studioOrigin);
    };
    const blockOf = (element: Element): PreviewBlock | null => {
      const path = element.getAttribute('data-studio-path');
      const kind = element.getAttribute('data-studio-kind');
      const name = element.getAttribute('data-studio-name');
      return path && name && (kind === 'block' || kind === 'field') ? { path, kind, name } : null;
    };
    // The bridge's own controls (the "+" buttons) are not part of the page.
    const isOwn = (target: EventTarget | null) =>
      target instanceof Element && target.closest('[data-studio-ui]') !== null;
    const markerAt = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest('[data-studio-path]:not([data-studio-path=""])')
        : null;

    const announce = () =>
      post({
        source: 'adstia-preview',
        type: 'ready',
        pageId,
        blocks: [...document.querySelectorAll('[data-studio-path]')]
          .map(blockOf)
          .filter((block): block is PreviewBlock => block !== null),
      });

    const onOver = (event: MouseEvent) => {
      if (isOwn(event.target)) return;
      const marker = markerAt(event.target);
      setHovered(marker);
      const block = marker && blockOf(marker);
      if ((block?.path ?? null) !== lastHover.current) {
        lastHover.current = block?.path ?? null;
        post({ source: 'adstia-preview', type: 'hover', block });
      }
    };
    const onLeave = () => {
      setHovered(null);
      lastHover.current = null;
      post({ source: 'adstia-preview', type: 'hover', block: null });
    };
    const onClick = (event: MouseEvent) => {
      const own = event.target instanceof Element && event.target.closest('[data-studio-insert]');
      if (own) {
        // "+" above or below a block: the studio opens its block picker for that place.
        event.preventDefault();
        event.stopPropagation();
        const path = own.getAttribute('data-studio-path-of');
        const where = own.getAttribute('data-studio-insert');
        if (path && (where === 'before' || where === 'after')) {
          post({ source: 'adstia-preview', type: 'insert', path, where });
        }
        return;
      }
      if (isOwn(event.target)) return;
      // Links: the studio opens them (this frame stays on the page being edited, whose draft
      // its token shows). Other controls keep working (tabs, accordions).
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (anchor instanceof HTMLAnchorElement) {
        const href = linkTarget(anchor);
        if (href === 'here') return; // "#section" on this page: scroll, as on the site
        event.preventDefault();
        event.stopPropagation();
        if (href) post({ source: 'adstia-preview', type: 'link', href });
        return;
      }
      const marker = markerAt(event.target);
      const block = marker && blockOf(marker);
      if (!block) return;
      setSelected(block.path);
      post({ source: 'adstia-preview', type: 'select', block });
    };
    // Forms (ZIP and quote forms) do not submit from the preview.
    const onSubmit = (event: SubmitEvent) => event.preventDefault();
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== studioOrigin || event.source !== window.parent) return;
      const message = parseStudioMessage(event.data);
      if (!message) return;
      if (message.type === 'refresh') {
        router.refresh();
        return;
      }
      if (message.type === 'tools') {
        setTools(message.tools);
        return;
      }
      setSelected(message.path);
      if (message.path) {
        document
          .querySelector(`[data-studio-path="${CSS.escape(message.path)}"]`)
          ?.firstElementChild?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    };
    // Outlines follow the page as it scrolls, resizes or re-renders after a refresh.
    let raf = 0;
    const redraw = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setFrame((n) => n + 1));
    };
    // Only the page content is watched: the outlines this bridge draws live outside <main>.
    let announceTimer: ReturnType<typeof setTimeout> | undefined;
    const observer = new MutationObserver(() => {
      redraw();
      clearTimeout(announceTimer);
      announceTimer = setTimeout(announce, 100);
    });

    document.addEventListener('mouseover', onOver, true);
    document.documentElement.addEventListener('mouseleave', onLeave);
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
    window.addEventListener('message', onMessage);
    window.addEventListener('scroll', redraw, true);
    window.addEventListener('resize', redraw);
    // Text changed in place after a refresh (a longer paragraph) moves the outlines too.
    observer.observe(document.querySelector('main') ?? document.body, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    announce();
    return () => {
      document.removeEventListener('mouseover', onOver, true);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('submit', onSubmit, true);
      window.removeEventListener('message', onMessage);
      window.removeEventListener('scroll', redraw, true);
      window.removeEventListener('resize', redraw);
      observer.disconnect();
      clearTimeout(announceTimer);
      cancelAnimationFrame(raf);
    };
  }, [pageId, router, studioOrigin]);

  const act = (action: BlockAction) => {
    if (tools && window.parent !== window) {
      window.parent.postMessage(
        { source: 'adstia-preview', type: 'action', path: tools.path, action },
        studioOrigin,
      );
    }
  };

  const selectedElement =
    selected && typeof document !== 'undefined'
      ? document.querySelector(`[data-studio-path="${CSS.escape(selected)}"]`)
      : null;

  return (
    <>
      {hovered && hovered !== selectedElement && <Outline element={hovered} variant="hover" />}
      {selectedElement && (
        <Outline
          element={selectedElement}
          variant="selected"
          bar={
            tools && tools.path === selected ? (
              <BlockBar key={tools.path} tools={tools} onAction={act} />
            ) : null
          }
        />
      )}
      {hovered && insertable(hovered) && <InsertPoints element={hovered} />}
    </>
  );
}

/**
 * Where a clicked link goes, for the studio: a path on this site ("/car-insurance?x=1#a"),
 * an absolute http(s) URL elsewhere, `'here'` for an anchor on this page, or null for links
 * the preview ignores (mailto:, tel:, javascript:). The preview's own query (its token) is not
 * part of a link to another page.
 */
export function linkTarget(
  anchor: Pick<HTMLAnchorElement, 'href'>,
  location: Pick<Location, 'origin' | 'pathname'> = window.location,
): string | 'here' | null {
  let url: URL;
  try {
    url = new URL(anchor.href);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.origin !== location.origin) return url.href;
  if (url.pathname === location.pathname && url.hash) return 'here';
  url.searchParams.delete(PREVIEW_PARAM);
  return `${url.pathname}${url.search}${url.hash}`;
}

/** "detailedCarrierCardItem" → "Detailed carrier card item". */
export const blockLabel = (blockType: string) => {
  const words = blockType
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * Blocks of a blocks field get "+" above and below them (studio.md §8, milestone 4): their path
 * ends in a row index. Field areas and blocks embedded in rich text do not.
 */
export const insertable = (element: Element) =>
  element.getAttribute('data-studio-kind') === 'block' &&
  /\.(0|[1-9]\d*)$/.test(element.getAttribute('data-studio-path') ?? '');

function InsertPoints({ element }: { element: Element }) {
  const box = boxOf(element);
  const path = element.getAttribute('data-studio-path');
  if (!box || !path) return null;
  const button = (where: 'before' | 'after', top: number) => (
    <button
      type="button"
      data-studio-insert={where}
      data-studio-path-of={path}
      title={where === 'before' ? 'Add a block above' : 'Add a block below'}
      aria-label={where === 'before' ? 'Add a block above' : 'Add a block below'}
      style={{
        position: 'fixed',
        top: top - 12,
        left: box.left + box.width / 2 - 12,
        width: 24,
        height: 24,
        borderRadius: 12,
        border: '2px solid #fff',
        background: '#0f766e',
        color: '#fff',
        font: '600 16px/18px system-ui, sans-serif',
        cursor: 'pointer',
        boxShadow: '0 1px 4px rgba(0,0,0,.3)',
        zIndex: 2147483647,
        padding: 0,
      }}
    >
      +
    </button>
  );
  return (
    <div data-studio-ui>
      {button('before', Math.max(box.top, 12))}
      {button('after', Math.min(box.bottom, window.innerHeight - 12))}
    </div>
  );
}

/** The box around a marker's content (a `display: contents` marker has no box of its own). */
const boxOf = (element: Element): DOMRect | null => {
  const range = document.createRange();
  range.selectNodeContents(element);
  const box = range.getBoundingClientRect();
  return box.width || box.height ? box : null;
};

function Outline({
  element,
  variant,
  bar,
}: {
  element: Element;
  variant: 'hover' | 'selected';
  /** The selected block's bar, in place of its name. */
  bar?: ReactNode;
}) {
  const box = boxOf(element);
  if (!box) return null;
  const colour = variant === 'selected' ? '#0f766e' : '#14b8a6';
  // The bar shows while some of the block is in view.
  if (bar && box.bottom > 36 && box.top < window.innerHeight - 8) {
    // Above the block; inside its top when there is no room; held at the top of the window
    // while a tall block scrolls under it.
    const top = Math.min(Math.max(box.top - 32, 4), Math.max(box.bottom - 32, 4));
    return (
      <>
        <div
          aria-hidden
          style={{
            position: 'fixed',
            top: box.top,
            left: box.left,
            width: box.width,
            height: box.height,
            outline: `3px solid ${colour}`,
            outlineOffset: -1,
            pointerEvents: 'none',
            zIndex: 2147483646,
          }}
        />
        <div
          data-studio-ui
          style={{
            position: 'fixed',
            top,
            left: Math.max(box.left - 1, 4),
            zIndex: 2147483647,
          }}
        >
          {bar}
        </div>
      </>
    );
  }
  return (
    <div
      aria-hidden
      style={{
        position: 'fixed',
        top: box.top,
        left: box.left,
        width: box.width,
        height: box.height,
        outline: `${variant === 'selected' ? 3 : 2}px solid ${colour}`,
        outlineOffset: -1,
        pointerEvents: 'none',
        zIndex: 2147483646,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: box.top < 22 ? 0 : -22,
          left: -1,
          padding: '2px 8px',
          background: colour,
          color: '#fff',
          font: '600 12px/18px system-ui, sans-serif',
          borderRadius: '4px 4px 0 0',
          whiteSpace: 'nowrap',
        }}
      >
        {element.getAttribute('data-studio-kind') === 'field'
          ? (element.getAttribute('data-studio-name') ?? '')
          : blockLabel(element.getAttribute('data-studio-name') ?? '')}
      </span>
    </div>
  );
}

// Line icons (24 × 24), as the studio draws them.
const ICON_PATHS = {
  parent: 'M15 6l-6 6 6 6',
  up: 'M12 19V5 M6 11l6-6 6 6',
  down: 'M12 5v14 M6 13l6 6 6-6',
  duplicate: 'M9 9h11v11H9z M5 15V4h11',
  ai: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  more: 'M6 12h.01 M12 12h.01 M18 12h.01',
} as const;

function BarIcon({ name }: { name: keyof typeof ICON_PATHS }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' ? 3.5 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

const BAR_FONT = '600 12px/16px system-ui, -apple-system, sans-serif';

const barButton = (enabled: boolean): CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  height: 26,
  minWidth: 26,
  justifyContent: 'center',
  padding: '0 6px',
  border: 0,
  borderRadius: 4,
  background: 'transparent',
  color: enabled ? '#fff' : 'rgba(255,255,255,.45)',
  font: BAR_FONT,
  cursor: enabled ? 'pointer' : 'default',
});

const MENU: {
  action: Exclude<BlockAction, 'parent' | 'up' | 'down' | 'duplicate'>;
  label: string;
}[] = [
  { action: 'copy', label: 'Copy' },
  { action: 'paste', label: 'Paste after' },
  { action: 'save', label: 'Save as section…' },
  { action: 'delete', label: 'Delete' },
];

/**
 * The bar on the selected block (studio-admin.md §24): ‹ parent, its name, ✨ AI (its AI chat,
 * studio-ai.md §9), ↑ ↓, duplicate and ⋯. A greyed-out button says why in its tooltip.
 */
export function BlockBar({
  tools,
  onAction,
}: {
  tools: BlockTools;
  onAction: (action: BlockAction) => void;
}) {
  const [open, setOpen] = useState(false);
  // The menu opens above the bar when the window has no room for it below.
  const [above, setAbove] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const state = (action: Exclude<BlockAction, 'parent'>) => tools.actions[action];
  const button = (
    action: BlockAction,
    icon: keyof typeof ICON_PATHS,
    label: string,
    text?: string,
  ) => {
    const value = action === 'parent' ? (tools.parent === null ? undefined : true) : state(action);
    if (value === undefined) return null;
    const enabled = value === true;
    return (
      <button
        type="button"
        aria-label={label}
        title={enabled ? label : `${label}: ${value}`}
        aria-disabled={!enabled}
        onClick={() => enabled && onAction(action)}
        style={barButton(enabled)}
      >
        <BarIcon name={icon} />
        {text}
      </button>
    );
  };
  const menuItems = MENU.filter(({ action }) => state(action) !== undefined);
  return (
    <div ref={barRef} style={{ position: 'relative' }}>
      <div
        role="toolbar"
        aria-label={`${tools.label} tools`}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          padding: 2,
          borderRadius: 6,
          background: '#0f766e',
          boxShadow: '0 2px 8px rgba(0,0,0,.25)',
          whiteSpace: 'nowrap',
        }}
      >
        {button('parent', 'parent', `Select ${tools.parent ?? 'parent'}`)}
        <span style={{ padding: '0 6px', color: '#fff', font: BAR_FONT }}>{tools.label}</span>
        {button('ai', 'ai', `AI for ${tools.label}`, ' AI')}
        {button('up', 'up', 'Move up')}
        {button('down', 'down', 'Move down')}
        {button('duplicate', 'duplicate', 'Duplicate')}
        {menuItems.length > 0 && (
          <button
            type="button"
            aria-label="More"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={() => {
              const box = barRef.current?.getBoundingClientRect();
              setAbove(box ? box.bottom + 40 + menuItems.length * 30 > window.innerHeight : false);
              setOpen((current) => !current);
            }}
            style={{
              ...barButton(true),
              background: open ? 'rgba(255,255,255,.2)' : 'transparent',
            }}
          >
            <BarIcon name="more" />
          </button>
        )}
      </div>
      {open && (
        <div
          role="menu"
          aria-label={`More for ${tools.label}`}
          style={{
            position: 'absolute',
            ...(above ? { bottom: 34 } : { top: 34 }),
            right: 0,
            minWidth: 170,
            padding: '4px 0',
            borderRadius: 8,
            background: '#fff',
            border: '1px solid #e2e8f0',
            boxShadow: '0 8px 24px rgba(15,23,42,.18)',
          }}
        >
          {menuItems.map(({ action, label }) => {
            const value = state(action);
            const enabled = value === true;
            return (
              <button
                key={action}
                type="button"
                role="menuitem"
                aria-disabled={!enabled}
                title={enabled ? undefined : String(value)}
                onClick={() => {
                  if (!enabled) return;
                  setOpen(false);
                  onAction(action);
                }}
                style={{
                  display: 'block',
                  width: '100%',
                  padding: '6px 12px',
                  border: 0,
                  background: 'transparent',
                  textAlign: 'left',
                  font: '500 13px/18px system-ui, -apple-system, sans-serif',
                  color: !enabled ? '#94a3b8' : action === 'delete' ? '#b91c1c' : '#0f172a',
                  cursor: enabled ? 'pointer' : 'default',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
