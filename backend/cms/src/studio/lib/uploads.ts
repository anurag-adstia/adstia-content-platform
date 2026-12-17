/**
 * What the studio accepts as a new media file (studio.md §8, milestone 5), checked in the
 * browser before the file goes straight to Payload's upload endpoint, which checks its own
 * rules (the media collection's file types, the required alt text, the editor's access).
 */

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** The file picker's `accept`: what the media library takes, without SVG. */
export const UPLOAD_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/avif,application/pdf';

/** The file picker's `accept` for a field that takes PDFs only (the File block). */
export const PDF_ACCEPT = 'application/pdf';

/** What a field's upload takes: PDFs only when its filter asks for PDFs, else the library's. */
export function acceptFor(filter: Record<string, unknown> | undefined): string {
  const mimeType = filter?.mimeType as { equals?: unknown } | undefined;
  return mimeType?.equals === PDF_ACCEPT ? PDF_ACCEPT : UPLOAD_ACCEPT;
}

/** Whether a new file is described as a file (PDF) rather than an image. */
export const isDocument = (type: string | undefined) => type === PDF_ACCEPT;

/** Why this file and alt text cannot be uploaded, or null when they can. */
export function uploadProblem(
  file: { name: string; type: string; size: number } | null,
  alt: string,
  accept: string = UPLOAD_ACCEPT,
): string | null {
  if (!file || file.size === 0) return 'Choose a file.';
  if (file.type === 'image/svg+xml') {
    // An SVG can carry scripts, and the site serves media from its own domain.
    return 'SVG files are not accepted. Use PNG, JPEG, WebP, GIF, AVIF or PDF.';
  }
  if (!accept.split(',').includes(file.type)) {
    return accept === PDF_ACCEPT
      ? 'Choose a PDF file.'
      : 'Use an image (PNG, JPEG, WebP, GIF, AVIF) or a PDF.';
  }
  if (file.size > MAX_UPLOAD_BYTES) return 'The file is larger than 10 MB.';
  const text = alt.trim();
  if (!text) {
    return isDocument(file.type)
      ? 'Describe the file, e.g. "2025 Medicare plan guide".'
      : 'Describe the image for screen readers and search engines.';
  }
  if (text.length > 300) {
    return isDocument(file.type)
      ? 'Keep the description under 300 characters.'
      : 'Keep the alt text under 300 characters.';
  }
  return null;
}

export const SIGNED_OUT_MESSAGE = 'Your session has ended. Sign in again.';

/** Where the browser sends a new media file: Payload's own upload endpoint, on this address. */
export const MEDIA_UPLOAD_URL = '/api/media?depth=0';

/** The request that uploads `file` to a site's media library, as Payload's REST API takes it. */
export function uploadRequest(file: File, alt: string, siteId: number): RequestInit {
  const body = new FormData();
  body.append('file', file, file.name);
  body.append('_payload', JSON.stringify({ alt: alt.trim(), site: siteId }));
  return { method: 'POST', body, credentials: 'same-origin' };
}

export type UploadOutcome =
  { ok: true; doc: Record<string, unknown> } | { ok: false; message: string; signedOut?: boolean };

/**
 * Payload's answer to an upload: the new document, or what to tell the editor. Field errors
 * (no alt text, a type the library does not take) come first, then Payload's message.
 */
export function uploadOutcome(status: number, body: unknown): UploadOutcome {
  const parsed = (typeof body === 'object' && body !== null ? body : {}) as {
    doc?: Record<string, unknown>;
    errors?: { message?: unknown; data?: { errors?: { message?: unknown }[] } }[];
  };
  if (status >= 200 && status < 300 && parsed.doc) return { ok: true, doc: parsed.doc };
  if (status === 401) return { ok: false, message: SIGNED_OUT_MESSAGE, signedOut: true };
  if (status === 403) return { ok: false, message: 'You may not upload files to this site.' };
  if (status >= 400 && status < 500) {
    const error = parsed.errors?.[0];
    const field = error?.data?.errors?.find((item) => typeof item.message === 'string')?.message;
    const message = typeof field === 'string' ? field : error?.message;
    if (typeof message === 'string' && message) return { ok: false, message };
  }
  return { ok: false, message: 'The CMS cannot be reached. Try again.' };
}

/**
 * Sends an upload and reads Payload's answer. Payload answers 403, not 401, when the session has
 * ended (the request then has no user), so a 403 first asks who is signed in: nobody means the
 * session ended, not that this person may not upload.
 */
export async function sendUpload(
  url: string,
  init: RequestInit,
  signedIn: () => Promise<boolean> = isSignedIn,
): Promise<UploadOutcome> {
  try {
    const response = await fetch(url, init);
    const outcome = uploadOutcome(response.status, await response.json().catch(() => null));
    if (response.status === 403 && !(await signedIn())) {
      return { ok: false, message: SIGNED_OUT_MESSAGE, signedOut: true };
    }
    return outcome;
  } catch {
    return uploadOutcome(0, null);
  }
}

/** Whether the browser still has a session. When that cannot be told, it is taken as yes. */
async function isSignedIn(): Promise<boolean> {
  try {
    const response = await fetch('/api/users/me', { credentials: 'same-origin' });
    if (!response.ok) return true;
    const body = (await response.json()) as { user?: unknown };
    return Boolean(body.user);
  } catch {
    return true;
  }
}
