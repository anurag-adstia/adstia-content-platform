/**
 * Parity check (design §11.4): fetches every URL in the old site's sitemap from the old site and
 * from the new web app, and compares what search engines and readers get: status (and redirect
 * target), <title>, meta tags, canonical, JSON-LD and the normalized HTML of <main>.
 *
 *   pnpm --filter @adstia/web parity --old=https://affordableplans.net \
 *     --new=http://affordableplans.localhost:3010 [--only=/car-insurance] [--out=.parity]
 *
 * Normalization removes differences that are not visible: whitespace, attribute order, the
 * site origin, image URLs (Storyblok CDN vs CMS media, compared by file name), next/image
 * wrappers and React-generated ids. Everything else counts. For each differing page the two
 * normalized <main> documents are written to --out, ready for a diff tool. Exits 1 on any
 * difference, so it can gate a cutover.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { parse, type HTMLElement, type Node } from 'node-html-parser';

export interface PageFacts {
  status: number;
  location: string | null;
  title: string | null;
  meta: Record<string, string>;
  canonical: string | null;
  jsonLd: string[];
  main: string[];
}

export interface Difference {
  field: string;
  old: string;
  new: string;
}

const IMAGE = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
/** React's generated ids (useId): «r1», :r1:, _R_abc_. */
const REACT_ID = /^(«[^»]*»|:[rR][^:]*:|_R_\w*_?)$/;
/**
 * A block id the migration had to make unique (a Storyblok _uid copied into several stories
 * gets "-<story id>"): page-local anchors such as #reviews-<id> change with it, link and target
 * alike, so the suffix is not compared.
 */
const UNIQUE_SUFFIX =
  /\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-\d+(-\d+)?\b/g;
export const stripUniqueSuffix = (value: string) => value.replace(UNIQUE_SUFFIX, '$1');
const ID_ATTRIBUTES = new Set([
  'id',
  'for',
  'aria-labelledby',
  'aria-controls',
  'aria-describedby',
]);
const URL_ATTRIBUTES = new Set(['src', 'href', 'poster', 'data-src', 'action']);
/** Storyblok asset fields that the old rich-text renderer copied onto <img>. */
const IMG_JUNK = new Set(['copyright', 'meta_data', 'source', 'id', 'focus', 'name']);
/** Attributes nobody sees: Storyblok's visual-editor markers and next/image's internal marker. */
const IGNORED_ATTRIBUTE = /^(data-blok-.*|data-nimg)$/;
/** Head meta tags that are layout plumbing, not content: every other named meta is compared. */
const IGNORED_META = new Set(['viewport', 'next-size-adjust', 'theme-color', 'color-scheme']);

/**
 * A URL as a comparable string: the site origins dropped, and images reduced to their file
 * name (Storyblok's /m/ resize suffix, next/image and the image proxy unwrapped).
 */
export function normalizeUrl(value: string, origins: string[]): string {
  let url = value.trim();
  for (let i = 0; i < 3; i++) {
    const wrapped = /^(?:https?:\/\/[^/]+)?\/(?:_next\/image|api\/proxy-image)\?(.*)$/.exec(url);
    const inner = wrapped && new URLSearchParams(wrapped[1]).get('url');
    if (!inner) break;
    url = inner;
  }
  const storyblok = /^https?:\/\/a\.storyblok\.com\/f\/.*?\/([^/]+?\.\w+)(?:\/m\/.*)?$/.exec(url);
  if (storyblok?.[1]) return `img:${decodeURIComponent(storyblok[1])}`;
  for (const origin of origins) {
    if (url === origin || url.startsWith(`${origin}/`) || url.startsWith(`${origin}?`)) {
      url = url.slice(origin.length) || '/';
    }
  }
  // Legacy bug: og:image glued the origin to an absolute URL ("https://affordableplans.nethttps//a…").
  if (/^https?\/\//.test(url)) return normalizeUrl(url.replace(/^(https?)\/\//, '$1://'), origins);
  // Legacy bug: breadcrumb JSON-LD prefixed absolute links with the origin again
  // ("https://affordableplans.net/https://affordableplans.net/car-insurance"). Same link.
  if (/^\/https?:\/\//.test(url)) return normalizeUrl(url.slice(1), origins);
  const pathname = url.split(/[?#]/)[0] ?? '';
  if (IMAGE.test(pathname) && (pathname.includes('/media/') || pathname.includes('/f/'))) {
    return `img:${decodeURIComponent(pathname.split('/').pop() ?? '')}`;
  }
  if (url.length > 1 && url.endsWith('/') && !url.includes('://')) url = url.slice(0, -1);
  return url;
}

const normalizeSrcset = (value: string, origins: string[]) =>
  value
    .split(',')
    .map((entry) => {
      const [url = '', size = ''] = entry.trim().split(/\s+/);
      return `${normalizeUrl(url, origins)} ${size}`.trim();
    })
    .join(', ');

const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();

/** The element tree as one line per tag and text run, attributes sorted and normalized. */
export function normalizeTree(root: HTMLElement, origins: string[]): string[] {
  const lines: string[] = [];
  const walk = (node: Node, depth: number) => {
    if (node.nodeType === 3) {
      const text = collapse(node.text);
      if (text) lines.push(`${'  '.repeat(depth)}${text}`);
      return;
    }
    if (node.nodeType !== 1) return; // comments
    const element = node as HTMLElement;
    const tag = element.tagName?.toLowerCase();
    if (!tag || ['script', 'style', 'noscript', 'template'].includes(tag)) return;
    // HTML attribute names are case-insensitive (React writes srcSet, dateTime, itemProp).
    const attributes = Object.entries(element.attributes)
      .map(([name, value]): [string, string] => [name.toLowerCase(), value])
      .filter(([name]) => !IGNORED_ATTRIBUTE.test(name))
      // target="_self" is the default: the same as no target.
      .filter(([name, value]) => !(name === 'target' && value.trim().toLowerCase() === '_self'))
      // Storyblok asset fields the old renderer copied onto <img> as (invalid) attributes.
      .filter(
        ([name, value]) => !(tag === 'img' && (IMG_JUNK.has(name) || (name === 'title' && !value))),
      )
      // rel="noopener noreferrer" on new-tab links: a security hint with no visible effect.
      .map(([name, value]): [string, string] => [
        name,
        name === 'rel'
          ? value
              .split(/\s+/)
              .filter((t) => !/^(noopener|noreferrer)$/i.test(t))
              .join(' ')
          : value,
      ])
      .filter(([name, value]) => !(name === 'rel' && !value))
      .map(([name, raw]) => {
        let value = raw;
        if (ID_ATTRIBUTES.has(name)) {
          value = value
            .split(/\s+/)
            .map((id) => (REACT_ID.test(id) ? 'react-id' : stripUniqueSuffix(id)))
            .join(' ');
        } else if (URL_ATTRIBUTES.has(name))
          value = stripUniqueSuffix(normalizeUrl(value, origins));
        else if (name === 'srcset' || name === 'imagesrcset')
          value = normalizeSrcset(value, origins);
        else if (name === 'style') value = collapse(value).replace(/;$/, '');
        else if (name === 'class') value = collapse(value).split(' ').sort().join(' ');
        return `${name}="${value}"`;
      })
      .sort();
    // A span without attributes (or with color:inherit) changes nothing on screen: Storyblok's
    // empty colour marks produced them. Its content counts, the wrapper does not.
    if (
      tag === 'span' &&
      attributes.every((a) => a === 'style="color:inherit"' || /^(data-[\w-]+|emoji)=/.test(a))
    ) {
      element.childNodes.forEach((child) => walk(child, depth));
      return;
    }
    // A formatting tag around nothing but a line break (<i><br></i>) renders as the <br>.
    const visible = element.childNodes.filter((c) => c.nodeType === 1 || collapse(c.text));
    if (
      ['i', 'em', 'b', 'strong', 'u', 's'].includes(tag) &&
      visible.length === 1 &&
      (visible[0] as HTMLElement).tagName?.toLowerCase() === 'br'
    ) {
      lines.push(`${'  '.repeat(depth)}<br>`);
      return;
    }
    lines.push(`${'  '.repeat(depth)}<${[tag, ...attributes].join(' ')}>`);
    // Adjacent links with the same attributes read as one link: the old renderer split a link
    // at every format change, the new one keeps one link around the whole run.
    let previousLink: string | null = null;
    element.childNodes.forEach((child) => {
      const isElement = child.nodeType === 1;
      const childTag = isElement ? (child as HTMLElement).tagName?.toLowerCase() : null;
      const key = childTag === 'a' ? JSON.stringify((child as HTMLElement).attributes) : null;
      if (key && key === previousLink) {
        (child as HTMLElement).childNodes.forEach((grandchild) => walk(grandchild, depth + 2));
        return;
      }
      if (isElement || collapse(child.text)) previousLink = key;
      walk(child, depth + 1);
    });
  };
  walk(root, 0);
  return lines;
}

/**
 * Sorted-key JSON with URLs normalized and empty values ("", null) dropped, so key order,
 * origins and "no value" spelled two ways don't count.
 */
export const canonicalJson = (value: unknown, origins: string[]): unknown => {
  if (Array.isArray(value)) return value.map((v) => canonicalJson(v, origins));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== null && v !== '' && v !== undefined)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, canonicalJson(v, origins)]),
    );
  }
  if (
    typeof value === 'string' &&
    /^((https?:)?\/\/|\/(_next\/image|api\/proxy-image)\?)/.test(value)
  )
    return normalizeUrl(value, origins);
  // The same instant written two ways: Storyblok's "2026-02-10 00:00" (UTC) and ISO.
  if (typeof value === 'string' && DATE_TIME.test(value)) {
    const date = new Date(/Z|[+-]\d\d:?\d\d$/.test(value) ? value : `${value.replace(' ', 'T')}Z`);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return value;
};

const MARKETPLACE = /^\/health-insurance\/marketplace-vs-employer-coverage$/;
const MARKETPLACE_DRIFT =
  'Content drift: the live page shows no author and its last save time as "updated"; Storyblok has an author (John Marshall) and an editorial date (Dec 25, 2025), which the migration follows. CHECK: confirm the author.';

const DATE_TIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d\d:?\d\d)?$/;

/**
 * Known differences inside otherwise comparable output: each `from` in the old page (its <main>
 * lines and JSON-LD) is replaced with `to` before comparing, and the page reports the reason
 * as accepted. Everything else on the page is still compared.
 */
export type Rewrite = { path?: RegExp; from: RegExp; to: string; reason: string };

export const REWRITES: Rewrite[] = [
  {
    from: /target="_new"/g,
    to: 'target="_blank"',
    reason:
      'Links set to open in "_new" (a named window) now use "_blank": both open a new tab; the CMS stores only "open in a new tab".',
  },
  {
    path: /^\/car-insurance\/types\/how-long-do-you-need-sr22$/,
    from: /href="car-insurance"/g,
    to: 'href="/car-insurance"',
    reason:
      'Legacy bug: a relative link ("car-insurance") led to /car-insurance/types/car-insurance (404). The migrated link goes to /car-insurance.',
  },
  {
    path: /^\/health-insurance\/(compare-health-insurance-plans|health-insurance-plan-types-explained)$/,
    from: /href="https:\/\/HealthCare\.gov"/g,
    to: 'href="http://HealthCare.gov"',
    reason:
      'Content drift: Storyblok now has http://HealthCare.gov here; the live page shows https. The migration follows Storyblok. CHECK: fix the link to https in the CMS.',
  },
  ...[
    [/datetime="2026-03-02T17:45:39\.549Z"/g, 'datetime="2025-12-25T00:00:00.000Z"'],
    [/March 2, 2026 at 12:45 PM/g, 'December 24, 2025 at 7:00 PM'],
  ].map(([from, to]) => ({
    path: MARKETPLACE,
    from: from as RegExp,
    to: to as string,
    reason: MARKETPLACE_DRIFT,
  })),
];

/** Links to a URL the old site only redirected from now point at the page itself. */
export const redirectRewrites = (redirects: { from: string; to: string }[]): Rewrite[] =>
  redirects.map(({ from, to }) => ({
    from: new RegExp(
      `(?<=(href=|"item":|"url":)")${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=")`,
      'g',
    ),
    to,
    reason:
      'Legacy links pointed at an old URL that only redirects (see the redirects compared above); the migration links to the page itself.',
  }));

/** Applies the rewrites to the old page; returns the reasons of those that changed something. */
export function applyRewrites(facts: PageFacts, pathname: string, rewrites: Rewrite[]): string[] {
  const used = new Set<string>();
  const apply = (text: string) => {
    let out = text;
    for (const rule of rewrites) {
      if (rule.path && !rule.path.test(pathname)) continue;
      const next = out.replace(rule.from, rule.to);
      if (next !== out) used.add(rule.reason);
      out = next;
    }
    return out;
  };
  facts.main = facts.main.map(apply);
  facts.jsonLd = facts.jsonLd.map(apply);
  return [...used];
}

/**
 * JSON-LD added with next/script `strategy="beforeInteractive"`: not a <script> tag in the HTML
 * but a `(self.__next_s=self.__next_s||[]).push([src, props])` call the browser runs on load.
 */
export function nextScriptJsonLd(root: HTMLElement): string[] {
  const found: string[] = [];
  for (const script of root.querySelectorAll('script')) {
    const match = /^\(self\.__next_s=self\.__next_s\|\|\[\]\)\.push\((.*)\)$/s.exec(
      script.text.trim(),
    );
    if (!match?.[1]) continue;
    try {
      const [, props] = JSON.parse(match[1]) as [unknown, Record<string, any>]; // eslint-disable-line @typescript-eslint/no-explicit-any -- next/script props
      if (props?.type !== 'application/ld+json') continue;
      const text = props.children ?? props.dangerouslySetInnerHTML?.__html;
      if (typeof text === 'string') found.push(text);
    } catch {
      // not a JSON push
    }
  }
  return found;
}

/**
 * The HTML a browser ends up with after React's streamed Suspense boundaries resolve: each
 * `<!--$?--><template id="B:n"></template>fallback<!--/$-->` is replaced with the content of
 * the hidden `<div id="S:n">` that `$RC("B:n","S:n")` moves into it. Without this, a page that
 * streams compares its loading skeletons instead of its content.
 */
export function resolveStreaming(html: string): string {
  const pairs = new Map<string, string>();
  for (const m of html.matchAll(/\$RC\("([^"]+)","([^"]+)"\)/g)) pairs.set(m[1] ?? '', m[2] ?? '');
  // $RS("S:n","P:n"): a segment that fills a bare placeholder, with no fallback around it.
  const placeholders = new Map<string, string>();
  for (const m of html.matchAll(/\$RS\("([^"]+)","([^"]+)"\)/g))
    placeholders.set(m[2] ?? '', m[1] ?? '');
  if (!pairs.size && !placeholders.size) return html;
  const root = parse(html, { comment: true });
  // Take the hidden segments out of the document first, so each marker below is found where
  // the browser puts it, never in a segment's hidden original.
  const segments = new Map<string, string>();
  const ranges: (readonly [number, number])[] = [];
  for (const div of root.querySelectorAll('div[hidden]')) {
    const id = div.getAttribute('id');
    if (!id?.startsWith('S:')) continue;
    segments.set(id, div.innerHTML);
    ranges.push(div.range);
  }
  let out = html;
  for (const [from, to] of ranges.sort((a, b) => b[0] - a[0])) {
    out = `${out.slice(0, from)}${out.slice(to)}`;
  }
  for (let pass = 0; pass < 20; pass++) {
    let changed = false;
    for (const [placeholder, segment] of placeholders) {
      const marker = `<template id="${placeholder}"></template>`;
      const at = out.indexOf(marker);
      const content = segments.get(segment);
      if (at < 0 || content === undefined) continue;
      out = `${out.slice(0, at)}${content}${out.slice(at + marker.length)}`;
      placeholders.delete(placeholder);
      changed = true;
    }
    for (const [boundary, segment] of pairs) {
      const marker = `<template id="${boundary}"></template>`;
      const at = out.indexOf(marker);
      const content = segments.get(segment);
      if (at < 0 || content === undefined) continue;
      const start = out.lastIndexOf('<!--$?-->', at);
      // The boundary's closing comment, skipping nested boundaries inside the fallback.
      let depth = 0;
      let end = -1;
      const tokens = /<!--\$[?!]?-->|<!--\/\$-->/g;
      tokens.lastIndex = at;
      for (let t = tokens.exec(out); t; t = tokens.exec(out)) {
        if (t[0] === '<!--/$-->') {
          if (depth === 0) {
            end = t.index + t[0].length;
            break;
          }
          depth--;
        } else depth++;
      }
      if (start < 0 || end < 0) continue;
      out = `${out.slice(0, start)}${content}${out.slice(end)}`;
      pairs.delete(boundary);
      changed = true;
    }
    if (!changed) break;
  }
  return out;
}

/** Everything compared about one page. */
export function pageFacts(html: string, origins: string[]): Omit<PageFacts, 'status' | 'location'> {
  const root = parse(resolveStreaming(html), { comment: false });
  const meta: Record<string, string> = {};
  for (const tag of root.querySelectorAll('meta')) {
    const key = tag.getAttribute('name') ?? tag.getAttribute('property');
    const content = tag.getAttribute('content');
    if (!key || content === undefined || IGNORED_META.has(key)) continue;
    meta[key] = /image|url$/.test(key) ? normalizeUrl(content, origins) : collapse(content);
  }
  const canonical = root.querySelector('link[rel="canonical"]')?.getAttribute('href');
  const jsonLd = [
    ...root.querySelectorAll('script[type="application/ld+json"]').map((script) => script.text),
    ...nextScriptJsonLd(root),
  ]
    .map((text) => {
      try {
        return JSON.stringify(canonicalJson(JSON.parse(text), origins));
      } catch {
        return `invalid JSON: ${collapse(text).slice(0, 80)}`;
      }
    })
    .sort();
  const main = root.querySelector('main');
  return {
    title: root.querySelector('title')?.text.trim() ?? null,
    meta,
    canonical: canonical ? normalizeUrl(canonical, origins) : null,
    jsonLd,
    main: main ? normalizeTree(main, origins) : [],
  };
}

/** Where two pages differ. The <main> difference shows the first differing lines. */
export function comparePages(a: PageFacts, b: PageFacts): Difference[] {
  const differences: Difference[] = [];
  const check = (field: string, x: unknown, y: unknown) => {
    const left = typeof x === 'string' ? x : JSON.stringify(x ?? null);
    const right = typeof y === 'string' ? y : JSON.stringify(y ?? null);
    if (left !== right) differences.push({ field, old: left, new: right });
  };
  // 301 and 308 are both permanent (308 also keeps the method); 302 and 307 both temporary.
  const kind = (status: number) => (status === 308 ? 301 : status === 307 ? 302 : status);
  check('status', kind(a.status), kind(b.status));
  check('redirect', a.location, b.location);
  check('title', a.title, b.title);
  for (const key of new Set([...Object.keys(a.meta), ...Object.keys(b.meta)])) {
    check(`meta ${key}`, a.meta[key] ?? null, b.meta[key] ?? null);
  }
  check('canonical', a.canonical, b.canonical);
  const ldCount = Math.max(a.jsonLd.length, b.jsonLd.length);
  for (let i = 0; i < ldCount; i++)
    check(`json-ld[${i}]`, a.jsonLd[i] ?? null, b.jsonLd[i] ?? null);
  const first = firstDifference(a.main, b.main);
  if (first !== null) {
    const context = (lines: string[]) => lines.slice(Math.max(0, first - 2), first + 3).join('\n');
    differences.push({
      field: `main (line ${first + 1}; ${a.main.length} vs ${b.main.length} lines)`,
      old: context(a.main),
      new: context(b.main),
    });
  }
  return differences;
}

export function firstDifference(a: string[], b: string[]): number | null {
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) if (a[i] !== b[i]) return i;
  return null;
}

/**
 * robots.txt as a set of rules: one line per user-agent group ("agents: rules"), sorted, plus
 * the sitemap and host lines, so order, comments and letter case of keys don't count.
 */
export function normalizeRobots(text: string, origins: string[]): string[] {
  const groups: { agents: string[]; rules: string[] }[] = [];
  const other: string[] = [];
  let current: { agents: string[]; rules: string[] } | null = null;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/#.*$/, '').trim();
    const match = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!match) continue;
    const key = (match[1] ?? '').toLowerCase();
    const value = (match[2] ?? '').trim();
    if (key === 'user-agent') {
      if (!current || current.rules.length) groups.push((current = { agents: [], rules: [] }));
      current.agents.push(value.toLowerCase());
    } else if (key === 'sitemap' || key === 'host') {
      other.push(`${key}: ${normalizeUrl(value, origins)}`);
    } else if (current) {
      current.rules.push(`${key}: ${value}`);
    }
  }
  return [
    ...groups.map((g) => `${g.agents.sort().join(', ')} => ${g.rules.sort().join('; ')}`),
    ...other,
  ].sort();
}

/* ------------------------------------------------------------------ crawl */

const USER_AGENT = 'adstia-parity-check/1.0';

type Fetched = { status: number; location: string | null; html: string };

async function fetchRaw(url: string): Promise<Fetched> {
  const response = await fetch(url, {
    redirect: 'manual',
    headers: { 'user-agent': USER_AGENT, accept: 'text/html' },
    signal: AbortSignal.timeout(60_000),
  });
  const location = response.headers.get('location');
  const html = response.status >= 300 && response.status < 400 ? '' : await response.text();
  return { status: response.status, location: location && new URL(location, url).toString(), html };
}

/** Fetches a page, or reads it from the cache file when there is one (--cached-old). */
async function fetchCached(url: string, cacheFile: string | null): Promise<Fetched> {
  if (cacheFile) {
    try {
      return JSON.parse(await readFile(cacheFile, 'utf8')) as Fetched;
    } catch {
      // not cached yet
    }
  }
  const fetched = await fetchRaw(url);
  if (cacheFile) await writeFile(cacheFile, JSON.stringify(fetched));
  return fetched;
}

const facts = (fetched: Fetched, origins: string[]): PageFacts => ({
  status: fetched.status,
  location: fetched.location ? normalizeUrl(fetched.location, origins) : null,
  ...pageFacts(fetched.html, origins),
});

async function sitemapPaths(origin: string): Promise<string[]> {
  const response = await fetch(`${origin}/sitemap.xml`, { headers: { 'user-agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${origin}/sitemap.xml: HTTP ${response.status}`);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => new URL((m[1] ?? '').trim()).pathname.replace(/(.)\/$/, '$1'))
    .sort();
}

async function pool<T>(items: T[], size: number, run: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: size }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await run(item);
    }),
  );
}

const slugFile = (pathname: string) =>
  pathname.replace(/^\/$/, 'home').replace(/^\//, '').replace(/\//g, '__');

/**
 * Known differences that are deliberate fixes of legacy bugs. They are listed in the report
 * under "Accepted" with their reason and do not fail the check. Keep this list short and
 * specific: anything else that differs is a parity failure.
 */
export const ACCEPTED: { path?: RegExp; field: RegExp; reason: string }[] = [
  {
    field: /^meta og:url$/,
    reason:
      'Legacy bug: every page set og:url to the homepage, so shared links previewed the homepage. The new site uses the page URL.',
  },
  {
    path: /^\/(site-navigation|site-schema)$/,
    field: /^(status|title|.*)$/,
    reason:
      'Legacy bug: the Storyblok settings stories rendered as broken pages and were in the sitemap. They are settings, not pages (404).',
  },
  {
    path: /^\/home$/,
    field: /.*/,
    reason:
      'The old site also served the homepage at /home (a duplicate, with its own canonical). It now redirects to / (301).',
  },
  {
    path: MARKETPLACE,
    field: /^json-ld\[\d+\]$/,
    reason: MARKETPLACE_DRIFT,
  },
  {
    path: /^\/knowledge$/,
    field: /^main/,
    reason:
      'The knowledge hub lists the latest articles; the old one included the unpublished /insurance-companies/geico draft. Follows the GEICO decision below.',
  },
  {
    path: /^\/insurance-companies\/geico$/,
    field: /^(status|title|.*)$/,
    reason:
      'Never published in Storyblok; the old site showed drafts publicly. Migrated as a draft (404). DECISION NEEDED: publish it, redirect it to /car-insurance/companies/geico, or drop it.',
  },
];

const acceptedReason = (pathname: string, field: string) =>
  ACCEPTED.find((rule) => (!rule.path || rule.path.test(pathname)) && rule.field.test(field))
    ?.reason;

type PageResult = {
  path: string;
  failed: Difference[];
  accepted: (Difference & { reason: string })[];
};

async function main() {
  const option = (name: string) =>
    process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
  const oldOrigin = (option('old') ?? 'https://affordableplans.net').replace(/\/$/, '');
  const newOrigin = (option('new') ?? 'http://affordableplans.localhost:3000').replace(/\/$/, '');
  const out = path.resolve(option('out') ?? '.parity');
  const only = option('only');
  // Both sites may print either origin (canonical URLs use the public domain).
  const origins = [oldOrigin, newOrigin, oldOrigin.replace('://', '://www.')];

  const [oldPaths, newPaths] = await Promise.all([
    sitemapPaths(oldOrigin),
    sitemapPaths(newOrigin),
  ]);
  // Every URL either sitemap lists, so pages missing from one sitemap are still compared.
  // --paths-file: more paths to compare, such as the old site's redirects (a JSON list of paths
  // or of { from } objects).
  const pathsFile = option('paths-file');
  const fileEntries = pathsFile
    ? (JSON.parse(await readFile(pathsFile, 'utf8')) as (string | { from: string; to?: string })[])
    : [];
  const filePaths = fileEntries.map((p) => (typeof p === 'string' ? p : p.from));
  const rewrites = [
    ...REWRITES,
    ...redirectRewrites(
      fileEntries.filter((p): p is { from: string; to: string } => typeof p === 'object' && !!p.to),
    ),
  ];
  const paths = only ? [only] : [...new Set([...oldPaths, ...newPaths, ...filePaths])].sort();
  console.log(`Comparing ${paths.length} URLs: ${oldOrigin} vs ${newOrigin}`);
  await mkdir(out, { recursive: true });
  // The old site is slow and does not change while the new one is being fixed: --cached-old
  // keeps its pages in <out>/old-cache between runs (delete the folder to refetch).
  const cacheDir = process.argv.includes('--cached-old') ? path.join(out, 'old-cache') : null;
  if (cacheDir) await mkdir(cacheDir, { recursive: true });

  const results: PageResult[] = [];
  const pages = new Map<string, { old: PageFacts; new: PageFacts }>();
  await pool(paths, 6, async (pathname) => {
    const result: PageResult = { path: pathname, failed: [], accepted: [] };
    results.push(result);
    try {
      const [oldPage, newPage] = await Promise.all([
        fetchCached(
          `${oldOrigin}${pathname}`,
          cacheDir && path.join(cacheDir, `${slugFile(pathname)}.json`),
        ),
        fetchRaw(`${newOrigin}${pathname}`),
      ]);
      const a = facts(oldPage, origins);
      const b = facts(newPage, origins);
      for (const reason of applyRewrites(a, pathname, rewrites)) {
        result.accepted.push({ field: 'rewritten', old: '', new: '', reason });
      }
      pages.set(pathname, { old: a, new: b });
      for (const difference of comparePages(a, b)) {
        const reason = acceptedReason(pathname, difference.field);
        if (reason) result.accepted.push({ ...difference, reason });
        else result.failed.push(difference);
      }
      if (result.failed.some((d) => d.field.startsWith('main'))) {
        await writeFile(path.join(out, `${slugFile(pathname)}.old.txt`), a.main.join('\n'));
        await writeFile(path.join(out, `${slugFile(pathname)}.new.txt`), b.main.join('\n'));
      }
    } catch (error) {
      result.failed.push({ field: 'fetch', old: '', new: String(error) });
    }
  });

  // Sitemap membership: each URL in only one sitemap needs an explanation.
  const sitemap: { path: string; side: 'old' | 'new'; reason: string | null }[] = [];
  if (!only) {
    for (const pathname of oldPaths.filter((p) => !newPaths.includes(p))) {
      const page = pages.get(pathname)?.new;
      const reason =
        acceptedReason(pathname, 'sitemap') ??
        (page?.meta.robots?.includes('noindex')
          ? 'Legacy bug: the old sitemap listed pages marked noindex. The new one leaves them out.'
          : null);
      sitemap.push({ path: pathname, side: 'old', reason });
    }
    for (const pathname of newPaths.filter((p) => !oldPaths.includes(p))) {
      const page = pages.get(pathname)?.old;
      const reason =
        page?.status === 200 && oldPaths.length >= 95
          ? 'Legacy bug: the old sitemap read only the first 100 Storyblok stories, so this live page was missing.'
          : null;
      sitemap.push({ path: pathname, side: 'new', reason });
    }
  }

  // Files beside the pages: robots.txt (as rules) and any --extra paths (exact body).
  const extras = ['/robots.txt', ...(option('extra')?.split(',').filter(Boolean) ?? [])];
  if (!only) {
    for (const extra of extras) {
      const result: PageResult = { path: extra, failed: [], accepted: [] };
      results.push(result);
      const [a, b] = await Promise.all([
        fetchRaw(`${oldOrigin}${extra}`),
        fetchRaw(`${newOrigin}${extra}`),
      ]);
      const body = (f: Fetched) =>
        extra === '/robots.txt' ? normalizeRobots(f.html, origins).join('\n') : f.html.trim();
      if (a.status !== b.status)
        result.failed.push({ field: 'status', old: String(a.status), new: String(b.status) });
      if (body(a) !== body(b)) result.failed.push({ field: 'body', old: body(a), new: body(b) });
    }
  }

  results.sort((x, y) => x.path.localeCompare(y.path));
  const failedPages = results.filter((r) => r.failed.length);
  const sitemapFailures = sitemap.filter((s) => !s.reason);
  const lines = [
    `# Parity: ${oldOrigin} vs ${newOrigin}`,
    '',
    `- ${results.length - failedPages.length} of ${results.length} URLs match (accepted differences aside).`,
    `- Sitemap: ${sitemapFailures.length} unexplained difference(s), ${sitemap.length - sitemapFailures.length} accepted.`,
    '',
    '## Failures',
    '',
    ...(failedPages.length || sitemapFailures.length ? [] : ['None.', '']),
    ...sitemapFailures.map((s) => `- sitemap: ${s.path} is only in the ${s.side} sitemap`),
    '',
  ];
  for (const { path: pathname, failed } of failedPages) {
    lines.push(`### ${pathname}`, '');
    for (const d of failed) {
      lines.push(
        `- **${d.field}**`,
        '',
        '  old:',
        '',
        fence(d.old),
        '',
        '  new:',
        '',
        fence(d.new),
        '',
      );
    }
  }
  lines.push('## Accepted', '');
  const accepted = new Map<string, string[]>();
  const accept = (reason: string, item: string) =>
    accepted.set(reason, [...(accepted.get(reason) ?? []), item]);
  for (const { path: pathname, accepted: items } of results) {
    for (const d of items) accept(d.reason, `${pathname}: ${d.field}`);
  }
  for (const s of sitemap)
    if (s.reason) accept(s.reason, `${s.path} (only in the ${s.side} sitemap)`);
  for (const [reason, items] of accepted) {
    lines.push(`### ${reason}`, '', ...[...new Set(items)].map((i) => `- ${i}`), '');
  }
  await writeFile(path.join(out, 'report.md'), lines.join('\n'));

  const byField = new Map<string, number>();
  for (const { failed } of failedPages) {
    for (const field of new Set(
      failed.map((d) => d.field.replace(/ \(line.*$/, '').replace(/\[\d+\]/, '')),
    )) {
      byField.set(field, (byField.get(field) ?? 0) + 1);
    }
  }
  console.log(
    `${results.length - failedPages.length}/${results.length} URLs match; sitemap: ${sitemapFailures.length} unexplained. Report: ${path.relative(process.cwd(), path.join(out, 'report.md'))}`,
  );
  for (const [field, count] of [...byField].sort((x, y) => y[1] - x[1])) {
    console.log(`  ${field}: ${count} page(s)`);
  }
  process.exitCode = failedPages.length || sitemapFailures.length ? 1 : 0;
}

const fence = (text: string) =>
  `  \`\`\`\n${text
    .split('\n')
    .map((l) => `  ${l}`)
    .join('\n')}\n  \`\`\``;

if (import.meta.main) await main();
