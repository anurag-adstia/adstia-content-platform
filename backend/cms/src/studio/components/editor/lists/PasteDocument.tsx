'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import { button, ERROR_TEXT, FIELD_SM, HELP, TEXTAREA } from '@/studio/components/ui';
import {
  importDocument,
  withImages,
  WORD_STYLE_MAP,
  type ImportedDocument,
} from '@/studio/lib/richtext/document';
import { MEDIA_UPLOAD_URL, sendUpload, uploadProblem, uploadRequest } from '@/studio/lib/uploads';

type Data = Record<string, unknown>;

/** A .docx file the browser reads: larger ones are mostly images, and slow to convert. */
const MAX_DOCX_BYTES = 20 * 1024 * 1024;
const DOCX_ACCEPT = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** The file an image of the document is uploaded as, or why it cannot be read. */
async function imageFile(src: string, name: string): Promise<File | string> {
  try {
    const response = await fetch(src);
    if (!response.ok) return 'it could not be downloaded';
    const blob = await response.blob();
    const extension = blob.type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'png';
    return new File([blob], `${name}.${extension}`, { type: blob.type });
  } catch {
    return 'it could not be downloaded';
  }
}

/**
 * Paste a whole document (studio-admin.md §30): a Google Doc or Word page pasted here, or a
 * .docx file, shown as the Content Sections it makes before anything changes. Insert uploads its
 * images to the site's media library and hands over the sections.
 */
export function PasteDocument({
  where,
  siteId,
  heroEmpty,
  onInsert,
  onClose,
}: {
  /** Where the sections go, as said to the editor ("Page sections, after Hero"). */
  where: string;
  siteId: number | null;
  /** The page's Hero has no heading yet: the document's title fills it. */
  heroEmpty: boolean;
  onInsert: (contents: Data[], title: string | null, notes: string[]) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [result, setResult] = useState<ImportedDocument | null>(null);
  const [alts, setAlts] = useState<string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const read = (input: { html?: string | null; text?: string | null }) => {
    const imported = importDocument(input);
    if (!imported.sections.length) {
      setProblem('There is no text in it. Copy the document (⌘A, ⌘C) and paste it here.');
      return;
    }
    setProblem(null);
    setResult(imported);
    setAlts(
      imported.images.map(
        (image) =>
          image.alt ||
          imported.sections[image.section]?.heading ||
          imported.title ||
          'Illustration',
      ),
    );
  };

  const readWord = async (file: File) => {
    if (file.size > MAX_DOCX_BYTES) return setProblem('The file is larger than 20 MB.');
    if (!/\.docx$/i.test(file.name)) {
      return setProblem('Choose a Word file (.docx). For a Google Doc, copy and paste it.');
    }
    setBusy('Reading the file…');
    try {
      const { default: mammoth } = await import('mammoth');
      const { value } = await mammoth.convertToHtml(
        { arrayBuffer: await file.arrayBuffer() },
        { styleMap: WORD_STYLE_MAP },
      );
      read({ html: value });
    } catch {
      setProblem('The file could not be read. Is it a Word document (.docx)?');
    } finally {
      setBusy(null);
    }
  };

  const insert = async () => {
    if (!result) return;
    const uploaded = new Map<number, number | string>();
    const notes: string[] = [];
    if (result.images.length && siteId === null) {
      notes.push('Images were left out: this page has no site to keep them.');
    } else {
      for (const [index, image] of result.images.entries()) {
        setBusy(`Uploading image ${index + 1} of ${result.images.length}…`);
        const alt = alts[index] ?? '';
        // Named from its alt text ("a-blue-car.png"): found by it in Assets, and read by search.
        const name =
          alt
            .toLowerCase()
            .normalize('NFKD')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 60) || `document-image-${index + 1}`;
        const file = await imageFile(image.src, name);
        const reason = typeof file === 'string' ? file : uploadProblem(file, alt);
        if (reason !== null || typeof file === 'string') {
          notes.push(`Image ${index + 1} was left out: ${reason}`);
          continue;
        }
        const outcome = await sendUpload(MEDIA_UPLOAD_URL, uploadRequest(file, alt, siteId!));
        if (outcome.ok) uploaded.set(image.key, outcome.doc.id as number | string);
        else {
          notes.push(`Image ${index + 1} was left out: ${outcome.message}`);
          if (outcome.signedOut) break;
        }
      }
    }
    if (result.lostImages) {
      notes.push(
        `${result.lostImages} ${result.lostImages === 1 ? 'image' : 'images'} could not be copied: add ${result.lostImages === 1 ? 'it' : 'them'} from Assets.`,
      );
    }
    setBusy(null);
    onInsert(
      result.sections.map((section) => withImages(section.content, uploaded)),
      result.title,
      notes,
    );
  };

  const count = result?.sections.length ?? 0;
  return (
    <dialog
      ref={dialog}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
      aria-labelledby={titleId}
      className="m-auto flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl p-0 backdrop:bg-scrim/40"
    >
      <div className="border-b border-slate-200 p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold text-ink">
            Paste a document
          </h2>
          <button
            type="button"
            aria-label="Close"
            disabled={Boolean(busy)}
            onClick={onClose}
            className={button({ variant: 'ghost', size: 'sm', icon: true })}
          >
            <Icon name="close" width={18} height={18} />
          </button>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Into {where}. Each H2 heading starts a Content Section.
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {!result ? (
          <>
            <textarea
              autoFocus
              aria-label="Paste the document here"
              placeholder="Paste a Google Doc or Word page here (⌘V)"
              value=""
              readOnly={Boolean(busy)}
              onChange={() => undefined}
              onPaste={(event) => {
                event.preventDefault();
                read({
                  html: event.clipboardData.getData('text/html'),
                  text: event.clipboardData.getData('text/plain'),
                });
              }}
              className={`${TEXTAREA} min-h-40 w-full`}
            />
            <div className="mt-3 flex items-center gap-3 text-sm text-slate-600">
              <span>or</span>
              <label className={button({ variant: 'secondary', size: 'sm' })}>
                <Icon name="upload" width={14} height={14} />
                Choose a Word file (.docx)
                <input
                  type="file"
                  accept={DOCX_ACCEPT}
                  className="sr-only"
                  disabled={Boolean(busy)}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file) void readWord(file);
                  }}
                />
              </label>
            </div>
            <p className={HELP}>
              Headings, lists, tables, links and bold or italic text come along; fonts and colours
              take the site&apos;s style.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold text-slate-800">
              {count} {count === 1 ? 'Content Section' : 'Content Sections'}
              {result.tables
                ? ` · ${result.tables} ${result.tables === 1 ? 'table' : 'tables'}`
                : ''}
              {result.images.length
                ? ` · ${result.images.length} ${result.images.length === 1 ? 'image' : 'images'}`
                : ''}
              {result.faqs.map((questions) => ` · FAQ with ${questions} questions`).join('')}
            </p>
            {result.title && (
              <p className="mt-1 text-sm text-slate-600">
                Title “{result.title}”:{' '}
                {heroEmpty
                  ? 'it becomes the Hero heading.'
                  : 'left out (the page has its own heading).'}
              </p>
            )}
            <ol className="mt-3 space-y-1 text-sm text-slate-700">
              {result.sections.map((section, index) => (
                <li key={index} className="flex gap-2">
                  <span className="w-5 shrink-0 text-right text-slate-400">{index + 1}.</span>
                  <span className="min-w-0 truncate">
                    {section.heading ?? <em className="text-slate-500">Intro (no heading)</em>}
                  </span>
                </li>
              ))}
            </ol>
            {result.images.length > 0 && (
              <section className="mt-5">
                <h3 className="mb-2 text-sm font-semibold text-slate-800">
                  Images: alt text for each
                </h3>
                <ul className="space-y-2">
                  {result.images.map((image, index) => (
                    <li key={image.key} className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element -- a preview of the document's own image */}
                      <img
                        src={image.src}
                        alt=""
                        className="h-12 w-16 shrink-0 rounded border border-slate-200 object-cover"
                      />
                      <input
                        aria-label={`Alt text for image ${index + 1}`}
                        value={alts[index] ?? ''}
                        maxLength={300}
                        onChange={(event) =>
                          setAlts((now) =>
                            now.map((alt, at) => (at === index ? event.target.value : alt)),
                          )
                        }
                        className={`${FIELD_SM} w-full`}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {result.lostImages > 0 && (
              <p className="mt-3 text-sm text-amber-700">
                {result.lostImages} {result.lostImages === 1 ? 'image' : 'images'} cannot be copied
                from a Word paste: choose the .docx file instead, or add{' '}
                {result.lostImages === 1 ? 'it' : 'them'} from Assets afterwards.
              </p>
            )}
          </>
        )}
        {problem && (
          <p role="alert" className={ERROR_TEXT}>
            {problem}
          </p>
        )}
        {busy && (
          <p role="status" className="mt-3 text-sm text-slate-600">
            {busy}
          </p>
        )}
      </div>

      {result && (
        <div className="flex justify-end gap-2 border-t border-slate-200 p-4">
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => {
              setResult(null);
              setProblem(null);
            }}
            className={button({ variant: 'secondary', size: 'sm' })}
          >
            Start again
          </button>
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void insert()}
            className={button({ variant: 'primary', size: 'sm' })}
          >
            Insert {count} {count === 1 ? 'section' : 'sections'}
          </button>
        </div>
      )}
    </dialog>
  );
}
