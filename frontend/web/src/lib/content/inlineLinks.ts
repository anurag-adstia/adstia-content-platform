/**
 * Links inside plain-text fields (table cells): `[text](url)` and bare `https://…` addresses.
 * Anything else stays text. Only safe targets become links: http(s), mailto:, tel:, a path
 * on this site ("/…") or an anchor ("#…"); `javascript:` and friends stay text.
 */

export type InlinePart =
  { kind: 'text'; text: string } | { kind: 'link'; text: string; href: string; external: boolean };

const PATTERN = /\[([^\]\n]+)\]\(\s*([^)\s]+)\s*\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;

/** The href when it is safe to link to, else null. */
export const safeHref = (href: string): string | null => {
  const value = href.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return value;
  if (/^\/(?!\/)/.test(value) || value.startsWith('#')) return value;
  return null;
};

const isExternal = (href: string) => /^https?:\/\//i.test(href);

export function inlineLinks(value: string | null | undefined): InlinePart[] {
  if (!value) return [];
  const parts: InlinePart[] = [];
  let last = 0;
  const push = (text: string) => {
    if (!text) return;
    const previous = parts[parts.length - 1];
    if (previous?.kind === 'text') previous.text += text;
    else parts.push({ kind: 'text', text });
  };
  for (const match of value.matchAll(PATTERN)) {
    const index = match.index ?? 0;
    push(value.slice(last, index));
    const [whole, label, target, bare] = match;
    const href = safeHref(bare ?? target ?? '');
    if (href) {
      parts.push({ kind: 'link', text: bare ?? label!, href, external: isExternal(href) });
    } else {
      push(whole);
    }
    last = index + whole.length;
  }
  push(value.slice(last));
  return parts;
}
