/**
 * Opening a page in Payload's admin goes to the studio (studio-in-admin.md §3). Only a page's own
 * edit address is sent on. These stay in Payload:
 * - `?form` ("Edit as form");
 * - sub-views (versions, API, preview), creating, and every other collection;
 * - any navigation from one of Payload's own page screens (its form, create, versions): Payload
 *   moves within them by itself (Duplicate, the Edit tab), and an editor who chose the form stays
 *   in it;
 * - a page just made in Payload's create form: Payload creates it on the server and redirects to
 *   its address with no trace of where it came from, so opening the create form sets a short-lived
 *   cookie (`CREATED_IN_FORM`) that keeps the new page's first address in Payload.
 */

/** Set by the proxy when Payload's create form opens; read once by the new page's address. */
export const CREATED_IN_FORM = 'studio-created-in-form';
export const CREATED_IN_FORM_SECONDS = 60;

/** Payload's create form for pages. */
export const isPageCreate = (url: URL) =>
  /^\/admin\/collections\/pages\/create\/?$/.test(url.pathname);
const PAGE_EDIT = /^\/admin\/collections\/pages\/([1-9]\d{0,15})\/?$/;
const PAGE_SCREEN = /^\/admin\/collections\/pages\/(create|[1-9]\d{0,15})(\/|$)/;

/** Where to send a request for `url`, or null to let Payload answer it. */
export function studioRedirect(
  url: URL,
  method = 'GET',
  referer: string | null = null,
  createdInForm = false,
): string | null {
  if (method !== 'GET' && method !== 'HEAD') return null;
  if (url.searchParams.has('form')) return null;
  const match = PAGE_EDIT.exec(url.pathname);
  if (!match) return null;
  if (createdInForm) return null;
  if (referer && fromPayloadPageScreen(url, referer)) return null;
  return `/admin/studio/pages/${match[1]}`;
}

function fromPayloadPageScreen(url: URL, referer: string) {
  try {
    const from = new URL(referer);
    return from.origin === url.origin && PAGE_SCREEN.test(from.pathname);
  } catch {
    return false;
  }
}

/** Payload's own form for a page, which the proxy leaves alone. */
export const pageFormHref = (id: number | string) => `/admin/collections/pages/${id}?form`;

/** Payload's own form for what the editor has open (authors are not sent to the studio). */
export const payloadFormHref = (doc: {
  collection: 'pages' | 'authors' | 'site-settings';
  id: number;
}) =>
  doc.collection === 'pages'
    ? pageFormHref(doc.id)
    : `/admin/collections/${doc.collection}/${doc.id}`;
