import { TEMPLATE_BODY_SETTINGS } from '@adstia/blocks';
import { randomBytes } from 'node:crypto';

/**
 * Moves a page onto a body (dynamic-pages.md §6): its template's parts become section blocks,
 * holding the page's content, so the page renders the same HTML. The template's fields keep a
 * copy: emptying the body brings the old page back.
 *
 * Rows in the body keep their ids (anchors such as #reviews-<id> are made from them) and the
 * template's copies get new ones: block tables are shared by every place a block is used, so
 * the two cannot have the same.
 */

type Data = Record<string, unknown>;

/**
 * What a moved page gets: its sections, the settings standing in for its template, and its
 * template's fields with new row ids.
 */
export type BodyUpdate = {
  body: Data[];
  pageStyle: string;
  schemaType: string | null;
  blockContext: string;
} & Data;

/** The fields of each template whose rows move into the body. */
const OLD_PARTS: Record<string, string[]> = {
  home: ['sections'],
  about: ['heroSection', 'aboutSections'],
  blog: ['heroSection', 'articleListing'],
  archive: ['heroSection'],
  insurance: ['heroSection', 'pageSection', 'contentSections'],
  carrier: ['heroSection', 'pageSection', 'contentSections'],
  legal: [],
};

const RELATED_FIELDS = ['relatedMode', 'relatedCardLayout', 'manualRelatedArticles'] as const;

/** A row id in Payload's format (24 hex characters, as an ObjectId). */
const newId = () => randomBytes(12).toString('hex');

const isRichText = (value: object) => 'root' in value;

/** A copy with new ids on every array row and block. Rich text keeps its own (it is JSON). */
export function withNewIds<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => {
      const copy = withNewIds(item);
      return copy && typeof copy === 'object' && 'id' in copy ? { ...copy, id: newId() } : copy;
    }) as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date) && !isRichText(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, withNewIds(item)]),
    ) as T;
  }
  return value;
}

const list = (value: unknown): Data[] => (Array.isArray(value) ? (value as Data[]) : []);

const hero = (page: Data): Data => ({ ...(page.heroSection as Data), blockType: 'hero' });

/** The sections that render what the page's template rendered. */
function sectionsOf(page: Data): Data[] | null {
  switch (page.template) {
    case 'home':
      return list(page.sections);
    case 'about':
      return [
        hero(page),
        ...list(page.aboutSections).map((group) => ({ ...group, blockType: 'columnSection' })),
      ];
    case 'blog':
      return [hero(page), { blockType: 'articleHub', lists: list(page.articleListing) }];
    case 'archive':
      // The archive template listed insurance guides, 10 a page.
      return [hero(page), { blockType: 'articleArchive', perPage: 10, onlyTemplate: 'insurance' }];
    case 'insurance':
    case 'carrier':
      return [
        hero(page),
        ...list(page.pageSection),
        {
          blockType: 'articleBody',
          groups: list(page.contentSections),
          showLastUpdatedBelowHero: page.showLastUpdatedBelowHero ?? null,
          ...Object.fromEntries(RELATED_FIELDS.map((name) => [name, page[name] ?? null])),
        },
      ];
    case 'legal':
      return [
        {
          blockType: 'legalText',
          title: page.title ?? null,
          subtitle: page.subtitle ?? null,
          effectiveDate: page.effectiveDate ?? null,
          lastUpdated: page.lastUpdated ?? null,
          content: page.content ?? null,
        },
      ];
    default:
      return null;
  }
}

/**
 * The body and settings for a page (its main document or a version's), or null when it has a
 * body already or a template this does not know.
 */
export function toBody(page: Data): BodyUpdate | null {
  if (list(page.body).length) return null;
  const template = String(page.template);
  const sections = sectionsOf(page);
  const settings = TEMPLATE_BODY_SETTINGS[template];
  if (!sections || !settings) return null;
  return {
    ...Object.fromEntries(
      (OLD_PARTS[template] ?? []).map((name) => [name, withNewIds(page[name])]),
    ),
    // Sections made here (hero, article body...) are new; moved ones keep their ids.
    body: sections.map((section) => ({ ...section, id: section.id ?? newId() })),
    pageStyle: settings.pageStyle,
    schemaType: settings.schemaType ?? null,
    blockContext: settings.blockContext,
  };
}

/** Undoes a move: an empty body and settings, or null when the page has no body. */
export function fromBody(page: Data): Data | null {
  if (!list(page.body).length) return null;
  return { body: [], pageStyle: null, schemaType: null, blockContext: null };
}
