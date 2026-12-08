'use client';

import {
  parseStudioMessage,
  PREVIEW_PARAM,
  type PreviewBlock,
  type PreviewMessage,
} from '@adstia/sdk';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/**
 * The preview side of click-to-edit (studio.md §4.2), rendered only in a studio preview.
 *
 * - Hovering a block outlines it and shows its name; clicking selects it and tells the studio.
 * - Clicking a link asks the studio to open it: another page of the site in the editor, any
 *   other site in a new tab (as in Storyblok's visual editor). Anchors on this page scroll.
 * - The studio selects blocks (from its tree or breadcrumb) and asks for a refresh after saving.
 * - Messages go only to the studio's origin, and only the studio's origin is listened to.
 */
export function StudioBridge({ studioOrigin, pageId }: { studioOrigin: string; pageId: number }) {
  const router = useRouter();
  const [hovered, setHovered] = useState<Element | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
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
    observer.observe(document.querySelector('main') ?? document.body, {
      childList: true,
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

  const selectedElement =
    selected && typeof document !== 'undefined'
      ? document.querySelector(`[data-studio-path="${CSS.escape(selected)}"]`)
      : null;

  return (
    <>
      {hovered && hovered !== selectedElement && <Outline element={hovered} variant="hover" />}
      {selectedElement && <Outline element={selectedElement} variant="selected" />}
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

function Outline({ element, variant }: { element: Element; variant: 'hover' | 'selected' }) {
  const box = boxOf(element);
  if (!box) return null;
  const colour = variant === 'selected' ? '#0f766e' : '#14b8a6';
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
