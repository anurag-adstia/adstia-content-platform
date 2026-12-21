import { evaluateShowRule, safeHref } from '@adstia/blocks';
import type { StudioField, StudioSchema } from '@adstia/sdk';

import { rowSummary } from '@/studio/lib/display';
import { pagePathOf } from '@/studio/lib/links';
import { fieldLabel, findField, resolveSelection } from '@/studio/lib/selection';

/**
 * The pre-publish checklist (studio-admin.md §32): what is worth fixing on a page before it goes
 * live: SEO, headings, images, links and empty or placeholder content. Pure, so it is tested
 * without a server.
 *
 * Two steps, because some answers are only on the server:
 * 1. `scanPage` walks the page as the editor shows it (the form schema, hidden fields and fields
 *    whose show rule is false left out) and finds what is wrong in the page itself. It also
 *    lists what must be looked up: the images used (their alt text), the pages linked to
 *    (published?) and the site paths linked to (is there a page or a redirect?).
 * 2. `pageChecks` adds what the looked-up facts say, and says where each problem is.
 *
 * It only warns: publishing is the editor's decision.
 */

type Data = Record<string, unknown>;

export type CheckLevel =
  /** Broken or wrong on the live page: a dead link, a second H1, an empty section. */
  | 'problem'
  /** Likely to hurt (search, readers) but the page works. */
  | 'warning'
  /** Worth doing; not shown before publishing, only when the editor checks the page. */
  | 'tip';

export type CheckGroup = 'seo' | 'structuredData' | 'headings' | 'images' | 'links' | 'content';

export interface PageCheck {
  group: CheckGroup;
  level: CheckLevel;
  message: string;
  /**
   * The field the check is about (a Payload field path; `#id` for a block in rich text); empty
   * when it is about the site, not the page (its settings).
   */
  path: string;
  /** What to select to show it: a block or row, or null for the page's own fields. */
  select: string | null;
  /** Where it is, for the list: "Article body › Content Section 3", or "Page". */
  where: string;
}

/** What `scanPage` found to look up. */
export interface PageRefs {
  /**
   * Images (and files) used, by media id. `alt`: the site shows the image with the media's alt
   * text (an image in text, a Hero's image); elsewhere it takes it from the block (a carrier's
   * name, an "Icon alt" field) or shows the image as decoration.
   */
  media: { id: number; path: string; alt: boolean }[];
  /** Pages and authors linked to or referenced. */
  docs: { collection: string; id: number; path: string; label: string }[];
  /** Paths on the site linked to as addresses ("/car-insurance", or the site's own domain). */
  sitePaths: { sitePath: string; href: string; path: string }[];
}

/** What the server found out about `PageRefs`, and about other pages of the site. */
export interface CheckFacts {
  /** Media by id: its alt text; null when the file is gone. Missing ids were not looked up. */
  media: Record<number, { alt: string | null; filename: string | null } | null>;
  /** Pages and authors by "collection:id": their name and whether live; null when gone. */
  docs: Record<string, { name: string | null; published: boolean } | null>;
  /** Site paths: whether a published page or author, or a redirect, answers there. */
  sitePaths: Record<string, boolean>;
  /** Another published page of the site with the same SEO title or meta description. */
  duplicates: { title?: string | null; description?: string | null };
  /**
   * The page's structured data: its kind ("article", "none", … as the site works it out) and
   * whether the site's settings name its Organization (null: not known). Pages only.
   */
  structuredData?: { kind: string; organization: boolean | null };
}

export const EMPTY_FACTS: CheckFacts = { media: {}, docs: {}, sitePaths: {}, duplicates: {} };

/** Search results show about this many characters of a title, and of a description. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
const TITLE_MIN = 25;
const DESCRIPTION_MIN = 70;

/** Words left in by mistake: "Lorem ipsum", TODO, TBD, "[insert …]". */
const PLACEHOLDER = [
  /lorem ipsum/i,
  /\b(?:TODO|TBD|TKTK|FIXME)\b/,
  /\[\s*(?:insert|add|link|tk|placeholder)\b[^\]]*\]/i,
];

/** The blocks whose content is a page's own text: listed in the table of contents. */
const SECTIONS = new Set(['contentSection', 'nestedContentSection']);
/**
 * The link fields the site renders, by name: a Button block's (its "Button text" goes nowhere
 * without one), an Insurance calculator's call to action (the home page when empty) and a
 * breadcrumb's (plain text when empty; the last is the page itself). Other link fields (a
 * carrier card's "Button URL", a table row's "Link") the site does not use: not checked.
 */
const SITE_LINKS: Record<string, { needed: boolean; text?: string }> = {
  ButtonUrl: { needed: true, text: 'ButtonText' },
  ctaUrl: { needed: false, text: 'ctaText' },
  link: { needed: false, text: 'label' },
};

/** The blocks whose image is the page's main picture, shown with the media's alt text. */
const HEROES = new Set(['hero', 'homeHeroSection']);

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const str = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** An id of a relationship or upload value (a number, or a populated document). */
const idOf = (value: unknown): number | null => {
  const id = isRecord(value) ? value.id : value;
  return typeof id === 'number' && Number.isInteger(id) && id > 0 ? id : null;
};

const textOf = (node: unknown): string => {
  if (!isRecord(node)) return '';
  if (node.type === 'text') return String(node.text ?? '');
  if (node.type === 'linebreak') return ' ';
  return Array.isArray(node.children) ? node.children.map(textOf).join('') : '';
};

const childrenOf = (node: unknown): unknown[] =>
  isRecord(node) && Array.isArray(node.children) ? node.children : [];

/** Whether a rich-text value has anything in it: text, an image or a block. */
export function richTextHasContent(value: unknown): boolean {
  const walk = (node: unknown): boolean => {
    if (!isRecord(node)) return false;
    if (['upload', 'block', 'inlineBlock', 'horizontalrule'].includes(String(node.type))) {
      return true;
    }
    if (node.type === 'text') return str(node.text) !== '';
    return childrenOf(node).some(walk);
  };
  return isRecord(value) && walk(value.root);
}

const hasPlaceholder = (text: string) => PLACEHOLDER.some((pattern) => pattern.test(text));

/** The block or row to select to show `path`: its deepest row (".3") or rich-text block ("#id"). */
export function selectPathOf(path: string): string | null {
  const parts = path.split('.');
  let last = -1;
  parts.forEach((part, index) => {
    if (/^\d+$/.test(part) || part.includes('#')) last = index;
  });
  return last === -1 ? null : parts.slice(0, last + 1).join('.');
}

/** A link group (`linkField`): a type of reference or custom, and a url. */
const isLinkGroup = (field: StudioField) => {
  const names = new Set(
    (field.fields ?? []).flatMap((each) =>
      each.name ? [each.name] : (each.fields ?? []).map((inner) => inner.name),
    ),
  );
  return names.has('type') && names.has('url') && names.has('reference');
};

/** The hostnames of the site, without www, for links written as full addresses to it. */
const hostOf = (domain: string) =>
  domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[/:].*$/, '')
    .replace(/^www\./, '');

interface Scan {
  checks: Omit<PageCheck, 'select' | 'where'>[];
  refs: PageRefs;
}

/**
 * Step 1: what is wrong in the page itself, and what must be looked up. `fields` are the
 * collection's fields (pages or authors); `domains` the site's hostnames.
 */
export function scanPage(
  schema: StudioSchema,
  fields: StudioField[],
  doc: Data,
  domains: string[] = [],
): Scan {
  const checks: Scan['checks'] = [];
  const refs: PageRefs = { media: [], docs: [], sitePaths: [] };
  const hosts = new Set(domains.map(hostOf).filter(Boolean));
  let faqs = 0;
  const add = (group: CheckGroup, level: CheckLevel, path: string, message: string) =>
    checks.push({ group, level, path, message });

  const shown = (field: Pick<StudioField, 'showWhen' | 'hidden'>, data: Data) =>
    !field.hidden && (!field.showWhen || evaluateShowRule(field.showWhen, doc, data));
  const join = (base: string, name: string) => (base ? `${base}.${name}` : name);

  /** A link's address: there, allowed, https, and on this site a page that exists. */
  const checkHref = (raw: unknown, path: string, label: string) => {
    const href = str(raw);
    if (!href) return add('links', 'problem', path, `${label} has no address.`);
    if (!safeHref(href))
      return add('links', 'problem', path, `${label}: “${href}” is not allowed.`);
    if (href === '#') return add('links', 'warning', path, `${label} goes nowhere (#).`);
    if (/^www\./i.test(href)) {
      return add(
        'links',
        'problem',
        path,
        `${label}: “${href}” has no https://, so browsers read it as a page of this site.`,
      );
    }
    let url: URL;
    try {
      url = new URL(href, 'https://this.site');
    } catch {
      return add('links', 'problem', path, `${label}: “${href}” is not a valid address.`);
    }
    if (url.protocol === 'http:' && !/^(localhost|127\.)/.test(url.hostname)) {
      add('links', 'warning', path, `${label} uses http://: use https:// (“${href}”).`);
    }
    const own =
      (url.hostname === 'this.site' && href.startsWith('/') && !href.startsWith('//')) ||
      ((url.protocol === 'https:' || url.protocol === 'http:') && hosts.has(hostOf(url.hostname)));
    // Files the site serves (/files/…), its API and assets (a file extension) are not pages.
    if (
      own &&
      !/^\/(?:files|api)\//.test(url.pathname) &&
      !/\.[a-z0-9]{2,5}$/i.test(url.pathname)
    ) {
      refs.sitePaths.push({ sitePath: pagePathOf(url.pathname), href, path });
    }
  };

  /** A relationship value (a page or author linked or referenced). */
  const addDoc = (relationTo: unknown, value: unknown, path: string, label: string) => {
    const collection = isRecord(value) && 'relationTo' in value ? value.relationTo : relationTo;
    const id = idOf(isRecord(value) && 'relationTo' in value ? value.value : value);
    if ((collection === 'pages' || collection === 'authors') && id) {
      refs.docs.push({ collection, id, path, label });
    }
  };

  /** A rich-text value: headings, links, images, embedded blocks, placeholder text. */
  const walkRichText = (field: StudioField, value: unknown, path: string) => {
    if (!isRecord(value) || !isRecord(value.root)) return;
    let previous: number | null = null;
    let text = '';
    const walk = (node: unknown) => {
      if (!isRecord(node)) return;
      switch (node.type) {
        case 'heading': {
          const level = Number(/^h([1-6])$/.exec(String(node.tag))?.[1] ?? 0);
          const words = textOf(node).trim();
          if (!words) add('headings', 'warning', path, `An empty H${level} heading.`);
          else if (level === 1) {
            add(
              'headings',
              'problem',
              path,
              `“${words}” is an H1: the Hero heading is the page's H1. Use H2.`,
            );
          } else if (previous !== null && level > previous + 1) {
            add(
              'headings',
              'warning',
              path,
              `“${words}” is an H${level} right after an H${previous}: a level is skipped.`,
            );
          }
          if (level) previous = level;
          break;
        }
        case 'link':
        case 'autolink': {
          const fields = isRecord(node.fields) ? node.fields : {};
          const words = textOf(node).trim();
          const label = words ? `The link “${words.slice(0, 40)}”` : 'A link';
          if (fields.linkType === 'internal') {
            const target = isRecord(fields.doc) ? fields.doc : null;
            if (!target || !idOf(target.value)) {
              add('links', 'problem', path, `${label} points to a page that is gone.`);
            } else addDoc(target.relationTo, target.value, path, label);
          } else checkHref(fields.url, path, label);
          break;
        }
        case 'upload': {
          const id = idOf(node.value);
          if (node.relationTo === 'media' && id) refs.media.push({ id, path, alt: true });
          break;
        }
        case 'block':
        case 'inlineBlock': {
          const data = isRecord(node.fields) ? node.fields : null;
          const block = data && schema.blocks[String(data.blockType)];
          if (data && block && typeof data.id === 'string') {
            walkBlock(String(data.blockType), block.fields, data, `${path}#${data.id}`);
          }
          return;
        }
        case 'text':
          text += ` ${String(node.text ?? '')}`;
          break;
      }
      childrenOf(node).forEach(walk);
    };
    walk(value.root);
    if (hasPlaceholder(text)) {
      add(
        'content',
        'problem',
        path,
        `${fieldLabel(field)} has placeholder text (${matchOf(text)}).`,
      );
    }
  };

  /** A block or row: rules of its own, then its fields. */
  const walkBlock = (
    blockType: string | null,
    blockFields: StudioField[],
    row: Data,
    path: string,
  ) => {
    if (blockType && SECTIONS.has(blockType)) {
      const content = row.content;
      if (!richTextHasContent(content)) {
        add('content', 'problem', path, 'An empty Content Section.');
      } else if (
        row.includeTableContent &&
        !childrenOf(isRecord(content) ? content.root : null).some(
          (node) => isRecord(node) && node.type === 'heading' && node.tag === 'h2',
        )
      ) {
        // The site leaves it out of the table of contents (it lists sections by their H2):
        // harmless, and common in imported pages (a section continuing the one before).
        add(
          'headings',
          'tip',
          `${path}.content`,
          'Ticked for the table of contents, but has no H2 heading, so it is not listed.',
        );
      }
    } else if (blockType && HEROES.has(blockType) && !str(row.heading)) {
      add('headings', 'problem', `${path}.heading`, 'The Hero has no heading: the page has no H1.');
    } else if (blockType === 'faq') {
      // Each FAQ is an FAQPage in the page's structured data; Google wants one per page.
      if (++faqs === 2) {
        add(
          'structuredData',
          'warning',
          path,
          'A second FAQ: the page then has two FAQ lists in its search data, which Google reports as an error. Put the questions in one FAQ.',
        );
      }
      const items = Array.isArray(row.faqItem) ? row.faqItem : [];
      if (!items.length) add('content', 'problem', path, 'An FAQ with no questions.');
      items.forEach((item, index) => {
        if (!isRecord(item)) return;
        const at = `${path}.faqItem.${index}`;
        if (!str(item.question))
          add('content', 'problem', at, `FAQ question ${index + 1} is empty.`);
        else if (!richTextHasContent(item.answer)) {
          add('content', 'problem', at, `“${str(item.question)}” has no answer.`);
        }
      });
    }
    walkFields(blockFields, row, path);
  };

  const walkFields = (list: StudioField[], data: Data, base: string) => {
    for (const field of list) {
      if (!shown(field, data)) continue;
      if (!field.name) {
        // Layout (row, collapsible, tabs): its fields sit at this level, or in a named tab.
        if (field.fields) walkFields(field.fields, data, base);
        for (const tab of field.tabs ?? []) {
          if (tab.showWhen && !evaluateShowRule(tab.showWhen, doc, data)) continue;
          if (!tab.name) walkFields(tab.fields, data, base);
          else if (isRecord(data[tab.name])) {
            walkFields(tab.fields, data[tab.name] as Data, join(base, tab.name));
          }
        }
        continue;
      }
      const path = join(base, field.name);
      const value = data[field.name];
      switch (field.type) {
        case 'text':
        case 'textarea':
          if (typeof value === 'string' && hasPlaceholder(value)) {
            add(
              'content',
              'problem',
              path,
              `${fieldLabel(field)} has placeholder text (${matchOf(value)}).`,
            );
          }
          break;
        case 'upload': {
          const ids = (Array.isArray(value) ? value : [value]).map(idOf);
          const media =
            field.relationTo === 'media' ||
            (Array.isArray(field.relationTo) && field.relationTo.includes('media'));
          // A Hero's image is shown with the media's alt text (see PageRefs.media).
          const alt =
            field.name === 'image' &&
            (HEROES.has(String(data.blockType)) || base === 'heroSection');
          if (media) for (const id of ids) if (id) refs.media.push({ id, path, alt });
          break;
        }
        case 'relationship':
          for (const each of Array.isArray(value) ? value : [value]) {
            addDoc(field.relationTo, each, path, fieldLabel(field));
          }
          break;
        case 'group':
          // A link never set is checked as empty (a Button with nowhere to go).
          if (isLinkGroup(field)) checkLink(field, isRecord(value) ? value : {}, data, path);
          else if (isRecord(value)) walkFields(field.fields ?? [], value, path);
          break;
        case 'array':
        case 'blocks':
          (Array.isArray(value) ? value : []).forEach((row, index) => {
            if (!isRecord(row)) return;
            const rowPath = `${path}.${index}`;
            if (field.type === 'blocks') {
              const blockType = String(row.blockType);
              walkBlock(blockType, schema.blocks[blockType]?.fields ?? [], row, rowPath);
            } else walkBlock(null, field.fields ?? [], row, rowPath);
          });
          break;
        case 'richText':
          walkRichText(field, value, path);
          break;
      }
    }
  };

  /** A link field the site renders (SITE_LINKS): its address or page. */
  const checkLink = (field: StudioField, link: Data, siblings: Data, path: string) => {
    const rule = field.name ? SITE_LINKS[field.name] : undefined;
    if (!rule) return;
    const words = rule.text ? str(siblings[rule.text]) : '';
    const label = words ? `The button “${words.slice(0, 40)}”` : fieldLabel(field);
    // Only an anchor: a jump within the page (the site renders "#anchor"), which works.
    const jump = Boolean(str(link.anchor).replace(/^#/, ''));
    if (link.type === 'custom') {
      if (str(link.url) || (rule.needed && !jump)) checkHref(link.url, `${path}.url`, label);
    } else if (link.reference !== null && link.reference !== undefined) {
      const reference = link.reference;
      if (isRecord(reference) && 'relationTo' in reference) {
        addDoc(reference.relationTo, reference.value, `${path}.reference`, label);
      } else addDoc('pages', reference, `${path}.reference`, label);
    } else if (rule.needed && !jump) {
      add('links', 'problem', `${path}.reference`, `${label} has no page or address to go to.`);
    }
  };

  walkFields(fields, doc, '');
  seoChecks(fields, doc, add);
  return { checks, refs };
}

/** The first placeholder in the text, as written, for the message. */
function matchOf(text: string): string {
  for (const pattern of PLACEHOLDER) {
    const found = pattern.exec(text);
    if (found) return `“${found[0]}”`;
  }
  return '';
}

/** SEO: the page's title, description, share image and noindex, where the collection has them. */
function seoChecks(
  fields: StudioField[],
  doc: Data,
  add: (group: CheckGroup, level: CheckLevel, path: string, message: string) => void,
) {
  if (findField(fields, 'metaTitle')) {
    const own = str(doc.metaTitle);
    const title = own || str(doc.name);
    if (!own) {
      add('seo', 'tip', 'metaTitle', 'No SEO title: search results show the page name.');
    }
    if (title.length > TITLE_MAX) {
      add(
        'seo',
        'warning',
        'metaTitle',
        `The SEO title is ${title.length} characters: search results cut it after about ${TITLE_MAX}.`,
      );
    } else if (own && own.length < TITLE_MIN) {
      add(
        'seo',
        'tip',
        'metaTitle',
        `The SEO title is short (${own.length} characters): aim for 50–60.`,
      );
    }
  }
  if (findField(fields, 'metaDescription')) {
    const description = str(doc.metaDescription);
    if (!description) {
      add(
        'seo',
        'warning',
        'metaDescription',
        'No meta description: search engines pick some text from the page instead.',
      );
    } else if (description.length > DESCRIPTION_MAX) {
      add(
        'seo',
        'warning',
        'metaDescription',
        `The meta description is ${description.length} characters: search results cut it after about ${DESCRIPTION_MAX}.`,
      );
    } else if (description.length < DESCRIPTION_MIN) {
      add(
        'seo',
        'tip',
        'metaDescription',
        `The meta description is short (${description.length} characters): aim for 120–160.`,
      );
    }
  }
  if (findField(fields, 'seoImage') && !idOf(doc.seoImage)) {
    add('seo', 'tip', 'seoImage', 'No social share image: shares show a plain link.');
  }
  if (findField(fields, 'preventIndex') && doc.preventIndex === true) {
    add(
      'seo',
      'warning',
      'preventIndex',
      '“Hide from search engines” is on: the page will not be found in search.',
    );
  }
}

/** The page's Hero image (as the site finds it): its body's first Hero's, else its hero group's. */
const heroImageOf = (doc: Data): number | null => {
  const body = Array.isArray(doc.body) ? doc.body : [];
  const hero = body.length
    ? body.find((block) => isRecord(block) && block.blockType === 'hero')
    : doc.heroSection;
  return isRecord(hero) ? idOf(hero.image) : null;
};

/** What the page's structured data (JSON-LD) needs: an article's image and author, the site's name. */
function structuredDataChecks(
  fields: StudioField[],
  doc: Data,
  facts: CheckFacts,
  add: (group: CheckGroup, level: CheckLevel, path: string, message: string) => void,
) {
  const data = facts.structuredData;
  if (!data) return;
  if (data.kind === 'article') {
    if (findField(fields, 'seoImage') && !idOf(doc.seoImage) && !heroImageOf(doc)) {
      add(
        'structuredData',
        'warning',
        'seoImage',
        'An article with no image: Google needs one to show it as an article. Add a social share image or a Hero image.',
      );
    }
    if (findField(fields, 'author') && !(Array.isArray(doc.author) && doc.author.length)) {
      add(
        'structuredData',
        'tip',
        'author',
        'No author: search engines see the site as the article’s author.',
      );
    }
  }
  if (data.organization === false) {
    add(
      'structuredData',
      'tip',
      '',
      'The site has no organization name (Site settings › Organization): search engines get no details about who publishes it.',
    );
  }
}

const ORDER: Record<CheckLevel, number> = { problem: 0, warning: 1, tip: 2 };

/**
 * Step 2: the page's checks with what the facts say added, each with where it is and what to
 * select to show it. Problems first, then warnings, then tips; in page order within each.
 */
export function pageChecks(
  schema: StudioSchema,
  fields: StudioField[],
  doc: Data,
  scan: Scan,
  facts: CheckFacts,
): PageCheck[] {
  const checks = [...scan.checks];
  const add = (group: CheckGroup, level: CheckLevel, path: string, message: string) =>
    checks.push({ group, level, path, message });

  // One message per image, however often it is used.
  const seen = new Set<string>();
  const once = (key: string) => !seen.has(key) && Boolean(seen.add(key));
  for (const { id, path, alt } of scan.refs.media) {
    if (!(id in facts.media)) continue;
    const media = facts.media[id];
    if (media === null) {
      if (once(`gone:${id}`))
        add('images', 'problem', path, 'An image that was deleted from Assets.');
    } else if (alt && media && !str(media.alt) && once(`alt:${id}`)) {
      add(
        'images',
        'warning',
        path,
        `${media.filename ? `“${media.filename}”` : 'An image'} has no alt text: add it in Assets.`,
      );
    }
  }
  for (const { collection, id, path, label } of scan.refs.docs) {
    const key = `${collection}:${id}`;
    if (!(key in facts.docs)) continue;
    const target = facts.docs[key];
    const noun = collection === 'authors' ? 'author page' : 'page';
    if (target === null)
      add('links', 'problem', path, `${label} points to a ${noun} that is gone.`);
    else if (target && !target.published) {
      add(
        'links',
        'warning',
        path,
        `${label} points to “${target.name ?? 'a page'}”, which is not published: visitors get “not found”.`,
      );
    }
  }
  for (const { sitePath, href, path } of scan.refs.sitePaths) {
    if (facts.sitePaths[sitePath] === false) {
      add('links', 'problem', path, `“${href}” is not a page of this site (and no redirect).`);
    }
  }
  structuredDataChecks(fields, doc, facts, add);
  if (facts.duplicates.title) {
    add('seo', 'warning', 'metaTitle', `Same SEO title as the page “${facts.duplicates.title}”.`);
  }
  if (facts.duplicates.description) {
    add(
      'seo',
      'warning',
      'metaDescription',
      `Same meta description as the page “${facts.duplicates.description}”.`,
    );
  }

  return checks
    .map((check, index) => ({ ...check, ...placeOf(schema, fields, doc, check.path), index }))
    .sort((a, b) => ORDER[a.level] - ORDER[b.level] || a.index - b.index)
    .map(({ index: _index, ...check }) => check);
}

/** What to select to show a field, and its place on the page in words. */
function placeOf(
  schema: StudioSchema,
  fields: StudioField[],
  doc: Data,
  path: string,
): Pick<PageCheck, 'select' | 'where'> {
  if (!path) return { select: null, where: 'Site settings' };
  let select = selectPathOf(path);
  // A top-level group's field (the hero section's heading): the group.
  if (select === null && path.includes('.')) select = path.split('.')[0]!;
  const selection = select ? resolveSelection({ ...schema, pages: fields }, doc, select) : null;
  if (!selection) return { select: null, where: 'Page' };
  const labels = selection.crumbs.slice(1).map((crumb) => crumb.label);
  // The block or row's summary (its heading, as in Layers): which of many sections it is.
  const { target } = selection;
  const summary =
    target.kind === 'page'
      ? null
      : rowSummary(target.fields, target.data)?.replace(/^Contents · /, '');
  if (summary && labels.length) {
    const words = summary.length > 40 ? `${summary.slice(0, 39).trimEnd()}…` : summary;
    labels[labels.length - 1] += ` “${words}”`;
  }
  const where = labels.join(' › ');
  return { select, where: where || 'Page' };
}
