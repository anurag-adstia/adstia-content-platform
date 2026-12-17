/**
 * Links clicked in the editor's preview (studio.md §4.2): where they lead. Pure, so the browser
 * and the server agree, and testable without either.
 */

export type LinkDestination =
  /** A page of the site: the editor opens it, if the site has a page or author there. */
  | { kind: 'site'; path: string; url: string }
  /** A file the site serves (the File block's Preview and Download, /files/...): a new tab. */
  | { kind: 'file'; url: string }
  /** Anywhere else: a new tab. */
  | { kind: 'external'; url: string };

const hostOf = (domain: string) =>
  domain
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '')
    .replace(/^www\./, '');

/**
 * `href` as the preview sent it (a site path, or an absolute http(s) URL; see the SDK's
 * `parsePreviewMessage`). An absolute link to the site's own domain, with or without www, is the
 * site's too: content often links that way. `url` is where a new tab would go: the preview's
 * origin for the site's pages, so it shows what that server has published.
 */
export function linkDestination(
  href: string,
  { previewOrigin, siteDomain }: { previewOrigin: string; siteDomain: string | null },
): LinkDestination | null {
  let url: URL;
  try {
    url = new URL(href, previewOrigin);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const own =
    url.origin === new URL(previewOrigin).origin ||
    (siteDomain !== null && hostOf(url.hostname) === hostOf(siteDomain));
  if (!own) return { kind: 'external', url: url.href };
  const local = new URL(`${url.pathname}${url.search}${url.hash}`, previewOrigin);
  if (url.pathname.startsWith('/files/')) return { kind: 'file', url: local.href };
  return { kind: 'site', path: pagePathOf(url.pathname), url: local.href };
}

/**
 * The page path a link's pathname stands for, as pages store it: decoded, without a trailing
 * slash ("/car-insurance/" → "/car-insurance"; the home page is "/").
 */
export function pagePathOf(pathname: string): string {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // A malformed escape: look it up as written.
  }
  path = path.replace(/\/+$/, '');
  return path === '' ? '/' : path;
}
