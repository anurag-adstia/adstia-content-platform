/**
 * Parts of the File block shared by its two displays: the header (PDF icon, title, description,
 * details) and the buttons. Plain components, usable on the server and in the browser.
 */

export const BUTTON =
  'inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

/** The main action: brand blue. */
export const PRIMARY_BUTTON = `${BUTTON} bg-primary-500 text-neutrals-50 hover:bg-primary-600`;

/** The second action: outlined. */
export const SECONDARY_BUTTON = `${BUTTON} border border-primary-200 bg-white text-primary-600 hover:bg-primary-50`;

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
  children,
}: {
  title: string;
  description?: string | null;
  details: string;
  className?: string;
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
          <span className="text-primary-600 block truncate text-base font-semibold">{title}</span>
          {description && (
            <span className="mt-0.5 block text-sm text-gray-600">{description}</span>
          )}
          <span className="mt-1 block text-xs text-gray-500">{details}</span>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </figcaption>
  );
}
