'use client';

import type * as PdfJs from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * The File block's viewer: the PDF's pages drawn with PDF.js inside the page, with page and zoom
 * controls, full screen and Open. It works the same in every browser, on phones and inside the
 * studio's sandboxed preview, where browsers' own PDF viewers do not show. PDF.js is loaded only
 * when the block comes near the screen, and each page is drawn only when it is about to be seen.
 * The legacy build of PDF.js is used: it supports older browsers too.
 */

/** Auto, Short, Tall: the File block's options. Page: the file's own viewer page (/files/<id>/view). */
export type PdfViewerHeight = 'auto' | 'short' | 'tall' | 'page';

type Props = {
  /** The file's address on the site (/files/<id>/<name>.pdf). */
  src: string;
  title: string;
  height: PdfViewerHeight;
  /** Where the file is saved from (Download in the error state). */
  downloadHref: string;
  /** Called with the number of pages once the file is read. */
  onPages?: (pages: number) => void;
};

type Lib = typeof PdfJs;
type Size = { width: number; height: number };

/** CSS pixels per PDF point: "100%" is the page at its printed size. */
const PX_PER_PT = 96 / 72;
const MIN_SCALE = 0.25 * PX_PER_PT;
const MAX_SCALE = 4 * PX_PER_PT;
const ZOOM_STEP = 1.25;
/** "Fit width" never makes a page wider than this, so full screen on a big monitor stays readable. */
const MAX_FIT_WIDTH = 1000;
/** Canvas pixels per page at most (iOS Safari refuses canvases over ~16.7 million pixels). */
const MAX_CANVAS_PIXELS = 8_388_608;
const FIXED_HEIGHT = { short: 560, tall: 880 } as const;
/** Up to this many pages, every page's size is read at the start, so the layout never shifts. */
const MAX_SIZED_PAGES = 400;

let libPromise: Promise<Lib> | null = null;

/** PDF.js, loaded once per page view; a failed load is tried again next time. */
function loadPdfJs(): Promise<Lib> {
  libPromise ??= import('pdfjs-dist/legacy/build/pdf.mjs').then((lib) => {
    // scripts/copy-pdfjs.ts puts the worker and data files in public/pdfjs/<version>/.
    lib.GlobalWorkerOptions.workerSrc = `${assetBase(lib.version)}pdf.worker.min.mjs`;
    return lib;
  });
  libPromise.catch(() => {
    libPromise = null;
  });
  return libPromise;
}

const assetBase = (version: string): string => `/pdfjs/${version}/`;

let sharedWorker: InstanceType<Lib['PDFWorker']> | null = null;

/** One PDF.js worker for every File block on the page (each would otherwise start its own). */
function workerFor(lib: Lib): InstanceType<Lib['PDFWorker']> {
  if (!sharedWorker || sharedWorker.destroyed) sharedWorker = new lib.PDFWorker();
  return sharedWorker;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Space around the pages, smaller on phones. */
const gutterFor = (width: number): number => (width < 640 ? 8 : 20);

type Loaded = { lib: Lib; doc: PDFDocumentProxy; first: Size };
type Failure = 'password' | 'failed';

export default function PdfViewer({ src, title, height, downloadHref, onPages }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [current, setCurrent] = useState(1);
  const [pageInput, setPageInput] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [sizes, setSizes] = useState<Size[] | null>(null);

  // Load PDF.js and the file only when the block comes near the screen.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (typeof IntersectionObserver === 'undefined') {
      queueMicrotask(() => setNear(true));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: '800px 0px' },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    let task: ReturnType<Lib['getDocument']> | null = null;
    loadPdfJs()
      .then(async (lib) => {
        if (cancelled) return;
        const base = assetBase(lib.version);
        task = lib.getDocument({
          url: src,
          worker: workerFor(lib),
          cMapUrl: `${base}cmaps/`,
          cMapPacked: true,
          standardFontDataUrl: `${base}standard_fonts/`,
          wasmUrl: `${base}wasm/`,
          iccUrl: `${base}iccs/`,
        });
        const doc = await task.promise;
        const page = await doc.getPage(1);
        const { width: w, height: h } = page.getViewport({ scale: 1 });
        if (cancelled) return;
        setLoaded({ lib, doc, first: { width: w, height: h } });
        onPages?.(doc.numPages);
        // Each page's own size (some files mix portrait and landscape), read once, so pages keep
        // their place while the reader jumps around.
        if (doc.numPages > 1 && doc.numPages <= MAX_SIZED_PAGES) {
          // Not awaited, and a failure only leaves the estimates: the pages already show.
          Promise.all(
            Array.from({ length: doc.numPages }, (_, i) =>
              doc.getPage(i + 1).then((p) => {
                const { width, height } = p.getViewport({ scale: 1 });
                return { width, height };
              }),
            ),
          )
            .then((all) => !cancelled && setSizes(all))
            .catch(() => {});
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const name = error instanceof Error ? error.name : '';
        if (name !== 'PasswordException') console.warn('PDF preview failed', error);
        setFailure(name === 'PasswordException' ? 'password' : 'failed');
      });
    return () => {
      cancelled = true;
      void task?.destroy();
    };
  }, [near, src, onPages]);

  // The pages area's width decides the "fit width" zoom.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const measure = () => setWidth(scroller.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  const gutter = gutterFor(width);
  const fitScale = loaded
    ? clamp(Math.min(width - gutter * 2, MAX_FIT_WIDTH) / loaded.first.width, MIN_SCALE, MAX_SCALE)
    : PX_PER_PT;
  const scale = zoom === 'fit' ? fitScale : zoom;
  const pages = loaded?.doc.numPages ?? 0;

  // The reader's place: the page under the upper third of the pages area, and how far down it.
  // Kept whenever the pages change size (zoom, a resized window, full screen).
  const anchorRef = useRef<{ page: number; fraction: number } | null>(null);
  const readPlace = () => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const line = scroller.scrollTop + scroller.clientHeight / 3;
    let shown: HTMLElement | null = null;
    for (const el of scroller.querySelectorAll<HTMLElement>('[data-page]')) {
      if (shown && el.offsetTop > line) break;
      shown = el;
    }
    if (!shown) return;
    const page = Number(shown.dataset.page);
    anchorRef.current = {
      page,
      fraction: clamp((line - shown.offsetTop) / Math.max(1, shown.offsetHeight), 0, 1),
    };
    setCurrent(page);
  };
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    const anchor = anchorRef.current;
    if (!scroller || !anchor) return;
    const el = scroller.querySelector<HTMLElement>(`[data-page="${anchor.page}"]`);
    if (!el) return;
    scroller.scrollTop =
      el.offsetTop + anchor.fraction * el.offsetHeight - scroller.clientHeight / 3;
  }, [scale, expanded, sizes]);

  const frameRef = useRef(0);
  const onScroll = () => {
    if (frameRef.current) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      readPlace();
    });
  };
  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const goTo = (page: number) => {
    const scroller = scrollRef.current;
    const target = clamp(Math.round(page), 1, Math.max(1, pages));
    const el = scroller?.querySelector<HTMLElement>(`[data-page="${target}"]`);
    if (!scroller || !el) return;
    // An instant jump, as in PDF viewers: a smooth scroll is cut short in Safari when a page
    // on the way changes size.
    scroller.scrollTop = el.offsetTop - gutter;
    setCurrent(target);
  };

  // Full screen: a layer over the whole window (the same in every browser and in the studio's
  // frame, where the Fullscreen API is not allowed). Escape closes it; focus returns to its button.
  useEffect(() => {
    if (!expanded) return;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    document.addEventListener('keydown', onKey);
    const expandButton = expandButtonRef.current;
    return () => {
      html.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
      expandButton?.focus();
    };
  }, [expanded]);

  // The frame's height: Auto fits the first page; Short and Tall are fixed. Never taller than
  // most of the window, so the page around it can still be scrolled on phones.
  const frameStyle: React.CSSProperties = expanded
    ? {}
    : height === 'auto'
      ? loaded
        ? { height: Math.ceil(loaded.first.height * fitScale + gutter * 2), maxHeight: '85vh' }
        : { aspectRatio: '8.5 / 11', maxHeight: '85vh' }
      : height === 'page'
        ? { height: '80vh', minHeight: 420 }
        : { height: FIXED_HEIGHT[height], maxHeight: '85vh' };

  const percent = Math.round((scale / PX_PER_PT) * 100);
  const status = failure ? 'error' : loaded ? 'ready' : 'loading';

  return (
    <div
      ref={rootRef}
      className={
        expanded
          ? 'fixed inset-0 z-[2147483000] flex flex-col bg-gray-100'
          : 'flex flex-col bg-gray-100'
      }
      role={expanded ? 'dialog' : undefined}
      aria-modal={expanded ? true : undefined}
      aria-label={expanded ? `${title} (PDF)` : undefined}
    >
      <Toolbar
        title={title}
        expanded={expanded}
        ready={status === 'ready'}
        current={current}
        pages={pages}
        pageInput={pageInput}
        percent={percent}
        fit={zoom === 'fit'}
        canZoomOut={scale > MIN_SCALE + 0.001}
        canZoomIn={scale < MAX_SCALE - 0.001}
        src={src}
        expandButtonRef={expandButtonRef}
        closeButtonRef={closeButtonRef}
        onPageInput={setPageInput}
        onGoTo={(page) => {
          setPageInput(null);
          if (Number.isFinite(page)) goTo(page);
        }}
        onZoomOut={() => setZoom(clamp(scale / ZOOM_STEP, MIN_SCALE, MAX_SCALE))}
        onZoomIn={() => setZoom(clamp(scale * ZOOM_STEP, MIN_SCALE, MAX_SCALE))}
        onFit={() => setZoom('fit')}
        onExpand={() => setExpanded(true)}
        onClose={() => setExpanded(false)}
      />
      <div
        ref={scrollRef}
        onScroll={onScroll}
        tabIndex={0}
        aria-label={`${title}, PDF preview`}
        aria-busy={status === 'loading'}
        className={`relative w-full overflow-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 ${expanded ? 'flex-1' : ''}`}
        style={frameStyle}
      >
        {status === 'ready' && loaded && (
          <div
            className="flex w-max min-w-full flex-col items-center"
            style={{ padding: gutter, gap: gutter }}
          >
            {Array.from({ length: pages }, (_, i) => (
              <PdfPage
                key={i + 1}
                lib={loaded.lib}
                doc={loaded.doc}
                number={i + 1}
                scale={scale}
                fitWidth={zoom === 'fit' ? Math.min(width - gutter * 2, MAX_FIT_WIDTH) : null}
                estimate={sizes?.[i] ?? loaded.first}
                scrollRef={scrollRef}
              />
            ))}
          </div>
        )}
        {status === 'loading' && (
          <div
            className="flex h-full min-h-48 w-full items-start justify-center"
            style={{ padding: gutter }}
          >
            <div className="flex aspect-[8.5/11] w-full max-w-[1000px] animate-pulse items-center justify-center bg-white shadow-sm">
              <span className="text-sm text-gray-500" role="status">
                Loading preview…
              </span>
            </div>
          </div>
        )}
        {status === 'error' && (
          <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="block text-sm font-semibold text-gray-700">
              {failure === 'password'
                ? 'This file is protected with a password.'
                : 'The preview could not be shown.'}
            </span>
            <span className="block text-sm text-gray-600">Download the file to read it.</span>
            <a
              href={downloadHref}
              className="bg-primary-500 hover:bg-primary-600 text-neutrals-50 inline-flex items-center rounded-full px-5 py-2.5 text-sm font-semibold"
            >
              Download
              <span className="sr-only"> {title} (PDF)</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

const TOOL =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-md text-gray-700 transition hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-40';

function Toolbar({
  expandButtonRef,
  closeButtonRef,
  ...props
}: {
  title: string;
  expanded: boolean;
  ready: boolean;
  current: number;
  pages: number;
  pageInput: string | null;
  percent: number;
  fit: boolean;
  canZoomOut: boolean;
  canZoomIn: boolean;
  src: string;
  expandButtonRef: React.RefObject<HTMLButtonElement | null>;
  closeButtonRef: React.RefObject<HTMLButtonElement | null>;
  onPageInput: (value: string) => void;
  onGoTo: (page: number) => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onFit: () => void;
  onExpand: () => void;
  onClose: () => void;
}) {
  const { ready, current, pages } = props;
  return (
    <div
      role="toolbar"
      aria-label="PDF controls"
      className="flex h-12 shrink-0 items-center gap-1 border-b border-gray-200 bg-white px-1.5 sm:gap-2 sm:px-3"
    >
      {props.expanded && (
        <span className="text-primary-600 hidden max-w-[30%] truncate pr-2 text-sm font-semibold lg:block">
          {props.title}
        </span>
      )}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          className={TOOL}
          onClick={() => props.onGoTo(current - 1)}
          disabled={!ready || current <= 1}
          aria-label="Previous page"
          title="Previous page"
        >
          <Icon path="M15 18l-6-6 6-6" />
        </button>
        <span className="flex items-center gap-1 text-sm text-gray-700">
          <input
            type="text"
            inputMode="numeric"
            aria-label={`Page number, of ${pages}`}
            disabled={!ready}
            value={props.pageInput ?? String(current)}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => props.onPageInput(event.target.value.replace(/\D/g, ''))}
            onBlur={() =>
              props.pageInput !== null && props.onGoTo(Number(props.pageInput) || current)
            }
            onKeyDown={(event) => {
              if (event.key === 'Enter')
                props.onGoTo(Number(props.pageInput ?? current) || current);
            }}
            className="h-8 w-10 rounded-md border border-gray-300 bg-white text-center text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-40"
          />
          <span className="tabular-nums whitespace-nowrap" aria-hidden="true">
            / {ready ? pages : '–'}
          </span>
        </span>
        <button
          type="button"
          className={TOOL}
          onClick={() => props.onGoTo(current + 1)}
          disabled={!ready || current >= pages}
          aria-label="Next page"
          title="Next page"
        >
          <Icon path="M9 18l6-6-6-6" />
        </button>
      </div>
      <span className="mx-1 hidden h-6 w-px bg-gray-200 sm:block" aria-hidden="true" />
      <div className="hidden items-center gap-0.5 sm:flex">
        <button
          type="button"
          className={TOOL}
          onClick={props.onZoomOut}
          disabled={!ready || !props.canZoomOut}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Icon path="M5 12h14" />
        </button>
        <span
          className="w-12 text-center text-sm text-gray-700 tabular-nums"
          aria-live="polite"
          aria-label={`Zoom ${props.percent}%`}
        >
          {ready ? `${props.percent}%` : '–'}
        </span>
        <button
          type="button"
          className={TOOL}
          onClick={props.onZoomIn}
          disabled={!ready || !props.canZoomIn}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Icon path="M12 5v14M5 12h14" />
        </button>
        <button
          type="button"
          className={TOOL}
          onClick={props.onFit}
          disabled={!ready || props.fit}
          aria-label="Fit to width"
          title="Fit to width"
        >
          <Icon path="M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3" />
        </button>
      </div>
      <div className="ml-auto flex items-center gap-0.5">
        {props.expanded ? (
          <button
            ref={closeButtonRef}
            type="button"
            className={TOOL}
            onClick={props.onClose}
            aria-label="Exit full screen"
            title="Exit full screen (Esc)"
          >
            <Icon path="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
          </button>
        ) : (
          <button
            ref={expandButtonRef}
            type="button"
            className={TOOL}
            onClick={props.onExpand}
            aria-label="Full screen"
            title="Full screen"
          >
            <Icon path="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </button>
        )}
        <a
          href={props.src}
          target="_blank"
          rel="noopener"
          className={TOOL}
          aria-label={`Open ${props.title} in a new tab`}
          title="Open in a new tab"
        >
          <Icon path="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
        </a>
      </div>
    </div>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

/**
 * One page: a box of the page's size, drawn (canvas plus text layer) only while it is on or near
 * the screen, and drawn again when the zoom changes. Until its own size is known the page takes
 * the first page's size.
 */
function PdfPage({
  lib,
  doc,
  number,
  scale,
  estimate,
  fitWidth,
  scrollRef,
}: {
  lib: Lib;
  doc: PDFDocumentProxy;
  number: number;
  scale: number;
  estimate: Size;
  /** In "fit width", the width no page may pass (a landscape page among portrait ones). */
  fitWidth: number | null;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasHolderRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [page, setPage] = useState<PDFPageProxy | null>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    if (typeof IntersectionObserver === 'undefined') {
      queueMicrotask(() => setVisible(true));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setVisible(entries.some((entry) => entry.isIntersecting)),
      { root: scrollRef.current, rootMargin: '100% 0px' },
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, [scrollRef]);

  useEffect(() => {
    if (!visible || page) return;
    let cancelled = false;
    doc
      .getPage(number)
      .then((loaded) => !cancelled && setPage(loaded))
      .catch((error: unknown) => console.warn(`PDF page ${number} failed`, error));
    return () => {
      cancelled = true;
    };
  }, [visible, page, doc, number]);

  const size = page ? page.getViewport({ scale: 1 }) : estimate;
  const drawScale = fitWidth ? Math.min(scale, fitWidth / size.width) : scale;

  useEffect(() => {
    if (!visible || !page) return;
    const holder = canvasHolderRef.current;
    const text = textRef.current;
    if (!holder || !text) return;

    const viewport = page.getViewport({ scale: drawScale });
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixels = viewport.width * viewport.height;
    const output = Math.min(ratio, Math.sqrt(MAX_CANVAS_PIXELS / pixels));
    // A new canvas replaces the old one once drawn, so zooming never flashes a blank page.
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width * output));
    canvas.height = Math.max(1, Math.floor(viewport.height * output));
    canvas.className = 'block size-full';
    canvas.setAttribute('aria-hidden', 'true');
    const render = page.render({
      canvas,
      viewport,
      transform: output === 1 ? undefined : [output, 0, 0, output, 0, 0],
    });
    let textLayer: InstanceType<Lib['TextLayer']> | null = null;
    let cancelled = false;

    render.promise
      .then(() => {
        if (cancelled) return;
        holder.replaceChildren(canvas);
        setDrawn(true);
        text.replaceChildren();
        textLayer = new lib.TextLayer({
          textContentSource: page.streamTextContent(),
          container: text,
          viewport,
        });
        return textLayer.render();
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'RenderingCancelledException') return;
        if (!cancelled) console.warn(`PDF page ${number} failed`, error);
      });

    return () => {
      cancelled = true;
      render.cancel();
      textLayer?.cancel();
    };
  }, [visible, page, drawScale, lib, number]);

  // A page far off screen gives its canvas back, so long files stay light on phones.
  useEffect(() => {
    if (visible) return;
    const holder = canvasHolderRef.current;
    const text = textRef.current;
    const timer = setTimeout(() => {
      holder?.replaceChildren();
      text?.replaceChildren();
      setDrawn(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [visible]);

  const style = {
    width: Math.floor(size.width * drawScale),
    height: Math.floor(size.height * drawScale),
    '--total-scale-factor': String(drawScale),
    '--scale-round-x': '1px',
    '--scale-round-y': '1px',
  } as React.CSSProperties;

  return (
    <div
      ref={boxRef}
      data-page={number}
      role="region"
      aria-label={`Page ${number}`}
      className={`relative shrink-0 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.15),0_4px_12px_rgba(0,0,0,0.06)] ${drawn ? '' : 'animate-pulse'}`}
      style={style}
    >
      <div ref={canvasHolderRef} className="absolute inset-0" />
      <div ref={textRef} className="pdfTextLayer" />
    </div>
  );
}
