import 'server-only';

import type { Payload, PayloadRequest, Where } from 'payload';

import type { CheckFacts, PageRefs } from '@/studio/lib/checklist';

/**
 * The pre-publish checklist's lookups (studio-admin.md §32): what the page alone cannot say.
 * Each runs as the editor (Payload checks access); what they may not read is left unchecked
 * rather than reported. A few queries per page, each bounded by what the page uses.
 */

type Data = Record<string, unknown>;
type As = { user: PayloadRequest['user']; overrideAccess: false };

const unique = <T>(values: T[]) => [...new Set(values)];
const idOf = (value: unknown): number | null => {
  const id = typeof value === 'object' && value !== null ? (value as Data).id : value;
  return typeof id === 'number' ? id : null;
};

/**
 * Pages saved before page types: their template's structured data. The website's own rule
 * (frontend/web/src/lib/content/pageSchemas.ts, `structuredDataOf`): keep the two the same.
 */
const TEMPLATE_STRUCTURED_DATA: Record<string, string> = {
  insurance: 'article',
  carrier: 'article',
  legal: 'webPage',
  about: 'aboutPage',
  blog: 'collectionPage',
  archive: 'collectionPage',
};

/** The page's structured data kind, as the site works it out: its own, its type's, its template's. */
async function structuredDataKind(payload: Payload, as: As, doc: Data): Promise<string> {
  if (typeof doc.structuredData === 'string' && doc.structuredData) return doc.structuredData;
  const typeId = idOf(doc.pageType);
  if (typeId) {
    const type = (await payload
      .findByID({
        collection: 'page-types',
        id: typeId,
        select: { defaults: true },
        depth: 0,
        ...as,
      })
      .catch(() => null)) as { defaults?: { structuredData?: string | null } } | null;
    const own = type?.defaults?.structuredData;
    if (own) return own;
  }
  return TEMPLATE_STRUCTURED_DATA[String(doc.template ?? '')] ?? 'none';
}
const LIMIT = 500;

/**
 * Of ids the editor could not read, those that exist: they are on another site or out of the
 * editor's reach, not gone, and are left unchecked. Only the ids are read, with access waived.
 */
async function existing(
  payload: Payload,
  collection: 'media' | 'pages' | 'authors',
  ids: number[],
): Promise<Set<number>> {
  if (!ids.length) return new Set();
  const { docs } = await payload.find({
    collection,
    where: { id: { in: ids } },
    select: {},
    depth: 0,
    limit: ids.length,
    pagination: false,
    overrideAccess: true,
  });
  return new Set(docs.map((doc) => doc.id));
}

export async function checkFacts(
  payload: Payload,
  as: As,
  page: { id: number; collection: 'pages' | 'authors'; site: number | null; doc: Data },
  refs: PageRefs,
): Promise<CheckFacts> {
  const facts: CheckFacts = { media: {}, docs: {}, sitePaths: {}, duplicates: {} };
  const tasks: Promise<void>[] = [];

  // Images: their alt text, or gone.
  const mediaIds = unique(refs.media.map((ref) => ref.id)).slice(0, LIMIT);
  if (mediaIds.length) {
    tasks.push(
      payload
        .find({
          collection: 'media',
          where: { id: { in: mediaIds } },
          select: { alt: true, filename: true },
          depth: 0,
          limit: mediaIds.length,
          pagination: false,
          ...as,
        })
        .then(async ({ docs }) => {
          const found = new Map(docs.map((doc) => [doc.id, doc]));
          const unread = mediaIds.filter((id) => !found.has(id));
          const elsewhere = await existing(payload, 'media', unread);
          for (const id of mediaIds) {
            const doc = found.get(id);
            if (doc) facts.media[id] = { alt: doc.alt ?? null, filename: doc.filename ?? null };
            else if (!elsewhere.has(id)) facts.media[id] = null;
          }
        }),
    );
  }

  // Pages and authors linked to: live or not, or gone. The live state is the main document's
  // (a draft saved after publishing leaves it published).
  for (const collection of ['pages', 'authors'] as const) {
    const ids = unique(
      refs.docs.filter((ref) => ref.collection === collection).map((ref) => ref.id),
    ).slice(0, LIMIT);
    if (!ids.length) continue;
    tasks.push(
      payload
        .find({
          collection,
          where: { id: { in: ids } },
          select: { name: true, _status: true },
          depth: 0,
          draft: false,
          limit: ids.length,
          pagination: false,
          ...as,
        })
        .then(async ({ docs }) => {
          const found = new Map(docs.map((doc) => [doc.id, doc as Data]));
          const elsewhere = await existing(
            payload,
            collection,
            ids.filter((id) => !found.has(id)),
          );
          for (const id of ids) {
            const doc = found.get(id);
            if (doc) {
              facts.docs[`${collection}:${id}`] = {
                name: typeof doc.name === 'string' ? doc.name : null,
                published: doc._status === 'published',
              };
            } else if (!elsewhere.has(id)) facts.docs[`${collection}:${id}`] = null;
          }
        }),
    );
  }

  // Site paths linked to as addresses: a published page or author there, or a redirect from it.
  const paths = unique(refs.sitePaths.map((ref) => ref.sitePath)).slice(0, LIMIT);
  if (paths.length && page.site) {
    const site = page.site;
    const answered = new Set<string>();
    const lookups = [
      ...(['pages', 'authors'] as const).map((collection) =>
        payload
          .find({
            collection,
            where: {
              and: [
                { site: { equals: site } },
                { path: { in: paths } },
                { _status: { equals: 'published' } },
              ],
            },
            select: { path: true },
            depth: 0,
            draft: false,
            limit: paths.length,
            pagination: false,
            ...as,
          })
          .then(({ docs }) => docs.forEach((doc) => answered.add(String(doc.path)))),
      ),
      payload
        .find({
          collection: 'redirects',
          where: { and: [{ site: { equals: site } }, { from: { in: paths } }] },
          select: { from: true },
          depth: 0,
          limit: paths.length,
          pagination: false,
          ...as,
        })
        .then(({ docs }) => docs.forEach((doc) => answered.add(String(doc.from)))),
    ];
    tasks.push(
      Promise.all(lookups).then(() => {
        for (const path of paths) facts.sitePaths[path] = answered.has(path);
      }),
    );
  }

  // Another live page of the site with the same SEO title or description (templates aside).
  if (page.collection === 'pages' && page.site) {
    const same = async (field: 'metaTitle' | 'metaDescription') => {
      const value = page.doc[field];
      if (typeof value !== 'string' || !value.trim()) return null;
      const where: Where = {
        and: [
          { site: { equals: page.site } },
          { id: { not_equals: page.id } },
          { [field]: { equals: value.trim() } },
          { _status: { equals: 'published' } },
          { isTemplate: { not_equals: true } },
        ],
      };
      const { docs } = await payload.find({
        collection: 'pages',
        where,
        select: { name: true },
        depth: 0,
        draft: false,
        limit: 1,
        ...as,
      });
      return docs[0] ? (docs[0].name ?? 'another page') : null;
    };
    tasks.push(
      Promise.all([same('metaTitle'), same('metaDescription')]).then(([title, description]) => {
        facts.duplicates = { title, description };
      }),
    );
  }

  // Structured data: the page's kind, and whether the site (its live settings) names its
  // Organization, which the site's JSON-LD needs.
  if (page.collection === 'pages') {
    const site = page.site;
    tasks.push(
      Promise.all([
        structuredDataKind(payload, as, page.doc),
        site
          ? payload
              .find({
                collection: 'site-settings',
                where: { site: { equals: site } },
                select: { organization: true },
                depth: 0,
                draft: false,
                limit: 1,
                ...as,
              })
              .then(({ docs }) => {
                const name = (docs[0] as Data | undefined)?.organization as Data | undefined;
                return typeof name?.name === 'string' && name.name.trim() !== '';
              })
              .catch(() => null)
          : null,
      ]).then(([kind, organization]) => {
        facts.structuredData = { kind, organization };
      }),
    );
  }

  // A lookup that fails leaves its part unchecked: the checklist never stops a publish.
  await Promise.all(tasks.map((task) => task.catch(() => undefined)));
  return facts;
}
