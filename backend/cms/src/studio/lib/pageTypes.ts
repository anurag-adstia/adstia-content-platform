/**
 * The site's page types as the studio uses them (dynamic-pages.md §7): the content types New
 * page offers, the content list's type filter and labels, which sections "Add block" offers.
 * A content type is a page type's id, as a string (the studio's `template` values).
 */

export interface StudioPageType {
  id: number;
  key: string;
  name: string;
  article: boolean;
  carrierReview: boolean;
  homepage: boolean;
  /** Section blocks its pages may add; empty: every one. */
  allowedBlocks: string[];
  /** The page New page copies by default, if any. */
  starterPage: number | null;
}

/** The fields the studio reads. */
export const PAGE_TYPE_SELECT = [
  'key',
  'name',
  'article',
  'carrierReview',
  'homepage',
  'allowedBlocks',
  'starterPage',
];

const idOf = (value: unknown): number | null => {
  const id = value && typeof value === 'object' ? (value as { id?: unknown }).id : value;
  return typeof id === 'number'
    ? id
    : typeof id === 'string' && /^\d+$/.test(id)
      ? Number(id)
      : null;
};

/** A page type document as the studio uses it. Pure. */
export const studioPageType = (doc: Record<string, unknown>): StudioPageType => ({
  id: Number(doc.id),
  key: String(doc.key ?? ''),
  name: String(doc.name ?? doc.key ?? ''),
  article: doc.article === true,
  carrierReview: doc.carrierReview === true,
  homepage: doc.homepage === true,
  allowedBlocks: Array.isArray(doc.allowedBlocks) ? doc.allowedBlocks.map(String) : [],
  starterPage: idOf(doc.starterPage),
});

/** A page's content type value: its page type's id, as a string ('' when it has none). */
export const contentTypeOf = (pageType: unknown): string => {
  const id = idOf(pageType);
  return id === null ? '' : String(id);
};

/** The options of a content type picker or filter. */
export const typeOptions = (types: readonly StudioPageType[]) =>
  types.map((type) => ({ value: String(type.id), label: type.name }));

/** The page type a content type value names, if the site has it. */
export const typeById = (types: readonly StudioPageType[], value: unknown) =>
  types.find((type) => String(type.id) === String(contentTypeOf(value) || value));

type Finder = {
  findDocuments(
    collection: string,
    options: { where?: Record<string, unknown>; select?: string[]; limit?: number; sort?: string },
  ): Promise<Record<string, unknown>[]>;
};

/** The site's page types, oldest first (the order they were set up in). */
export async function sitePageTypes(cms: Finder, siteId: number): Promise<StudioPageType[]> {
  const docs = await cms.findDocuments('page-types', {
    where: { site: { equals: siteId } },
    select: PAGE_TYPE_SELECT,
    sort: 'id',
    limit: 200,
  });
  return docs.map(studioPageType);
}

/**
 * The site's page type a content type value names: a page type id, or (older callers, imports)
 * a page type key such as "insurance". Null when the site has none such.
 */
export async function resolveContentType(
  cms: Finder,
  siteId: number,
  value: unknown,
): Promise<StudioPageType | null> {
  const text = String(value ?? '');
  if (!/^[a-z0-9-]{1,40}$/.test(text)) return null;
  const match = /^\d+$/.test(text) ? { id: { equals: Number(text) } } : { key: { equals: text } };
  const [doc] = await cms.findDocuments('page-types', {
    where: { and: [{ site: { equals: siteId } }, match] },
    select: PAGE_TYPE_SELECT,
    limit: 1,
  });
  return doc ? studioPageType(doc) : null;
}

type SchemaField = {
  name?: string;
  type: string;
  blocks?: string[];
  fields?: SchemaField[];
  tabs?: { fields: SchemaField[] }[];
};

/**
 * The page's fields with "Add block" in its sections limited to what its type allows (all when
 * the type allows everything). Sections already on the page stay, so they can still be selected
 * and edited. Only the page's own `body` changes, wherever it sits (tabs, rows). Pure.
 */
export function withAllowedSections<F extends SchemaField>(
  fields: F[],
  type: StudioPageType | null | undefined,
  body: unknown,
): F[] {
  if (!type?.allowedBlocks.length) return fields;
  const present = new Set(
    (Array.isArray(body) ? body : []).map((block) =>
      String((block as { blockType?: unknown }).blockType),
    ),
  );
  const narrow = (list: SchemaField[]): SchemaField[] =>
    list.map((field) => {
      if (field.name === 'body' && field.type === 'blocks') {
        const all = field.blocks ?? [];
        return {
          ...field,
          blocks: all.filter((slug) => type.allowedBlocks.includes(slug) || present.has(slug)),
          // "Add block" and paste offer only what the type allows.
          addable: all.filter((slug) => type.allowedBlocks.includes(slug)),
        };
      }
      if (field.name) return field;
      return {
        ...field,
        ...(field.fields && { fields: narrow(field.fields) }),
        ...(field.tabs && {
          tabs: field.tabs.map((tab) => ({ ...tab, fields: narrow(tab.fields) })),
        }),
      };
    });
  return narrow(fields) as F[];
}
