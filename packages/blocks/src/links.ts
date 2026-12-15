/**
 * Link addresses: the one rule the CMS (saving, the studio's paste) and the website (rendering)
 * share, so no address that runs script ever reaches a page.
 */

/** Schemes a link may use; any other (javascript:, data:, vbscript:…) is refused. */
const SAFE_SCHEMES = new Set(['http', 'https', 'mailto', 'tel', 'sms']);

/**
 * A link address as it is safe to render: trimmed; null for an empty address or one whose
 * scheme is not a web, mail or phone one. Browsers ignore tabs, newlines and other control
 * characters inside a scheme ("java\tscript:"), so the scheme is read without them. Relative
 * addresses ("/page", "#faq", "?tag=x") and ones without a scheme ("www.site.com") are kept.
 */
export const safeHref = (url: string | null | undefined): string | null => {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  // eslint-disable-next-line no-control-regex -- control characters are what is removed
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed.replace(/[\u0000- ]/g, ''));
  return scheme && !SAFE_SCHEMES.has(scheme[1]!.toLowerCase()) ? null : trimmed;
};

/**
 * An address as a link stores it: trimmed; spaces dropped from a phone number
 * ("tel:+1 800 555 0100") and written as %20 elsewhere (a pasted "mailto:…?subject=Hi there").
 */
export const tidyHref = (url: string): string => {
  const trimmed = url.trim();
  return /^tel:/i.test(trimmed) ? trimmed.replace(/\s+/g, '') : trimmed.replace(/\s/g, '%20');
};
