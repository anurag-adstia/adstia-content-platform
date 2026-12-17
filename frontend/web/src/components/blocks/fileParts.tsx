/**
 * Parts of the File block shared by its two displays: the header (PDF icon, title, description,
 * details) and the buttons. Plain components, usable on the server and in the browser.
 */

/** Buttons share the row on phones, and keep their own width from the small breakpoint. */
export const BUTTON =
  'inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold no-underline transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:flex-none';

/** The main action: brand blue. */
export const PRIMARY_BUTTON = `${BUTTON} bg-primary-500 text-neutrals-50 hover:bg-primary-600`;

/** The second action: outlined. */
export const SECONDARY_BUTTON = `${BUTTON} border border-primary-200 bg-white text-primary-600 hover:bg-primary-50`;

const ICON = {
  'aria-hidden': true,
  viewBox: '0 0 24 24',
  className: 'size-4 shrink-0',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** An eye: Preview. */
export function PreviewIcon() {
  return (
    <svg {...ICON}>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/** An arrow into a tray: Download. */
export function DownloadIcon() {
  return (
    <svg {...ICON}>
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}

/** A red document with "PDF" on it: the File block's card. */
export function PdfBadgeIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 shrink-0">
      <path d="M8 2h11l7 7v19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" fill="#ef4444" />
      <path d="M19 2v5a2 2 0 0 0 2 2h5" fill="#fca5a5" />
      <text
        x="16"
        y="23"
        textAnchor="middle"
        fontSize="7"
        fontWeight="700"
        fill="#fff"
        fontFamily="Arial, sans-serif"
      >
        PDF
      </text>
    </svg>
  );
}

function PdfIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-10 shrink-0 text-red-600"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
      <text
        x="12"
        y="17.5"
        textAnchor="middle"
        fontSize="5.5"
        fontWeight="700"
        fill="currentColor"
        stroke="none"
      >
        PDF
      </text>
    </svg>
  );
}

/** "PDF · 1.2 MB · 12 pages". */
export function fileDetails(size: string, pages?: number | null): string {
  const count = pages ? `${pages} ${pages === 1 ? 'page' : 'pages'}` : '';
  return ['PDF', size, count].filter(Boolean).join(' · ');
}

export function FileHeader({
  title,
  description,
  details,
  className = '',
  heading = false,
  children,
}: {
  title: string;
  description?: string | null;
  details: string;
  className?: string;
  /** The title as the page's heading (the file's viewer page). */
  heading?: boolean;
  /** The buttons. */
  children: React.ReactNode;
}) {
  return (
    <figcaption
      className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5 ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <PdfIcon />
        {/* Spans, not paragraphs: the rich text around the block styles its paragraphs. */}
        <div className="min-w-0 leading-snug">
          {heading ? (
            <h1 className="text-primary-600 m-0 truncate text-lg font-semibold sm:text-xl">
              {title}
            </h1>
          ) : (
            <span className="text-primary-600 block truncate text-base font-semibold">{title}</span>
          )}
          {description && <span className="mt-0.5 block text-sm text-gray-600">{description}</span>}
          <span className="mt-1 block text-xs text-gray-500">{details}</span>
        </div>
      </div>
      <div className="flex w-full shrink-0 gap-2 sm:w-auto">{children}</div>
    </figcaption>
  );
}
