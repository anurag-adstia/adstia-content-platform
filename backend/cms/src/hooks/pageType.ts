import { PAGE_TYPE_FEATURES } from '@adstia/blocks';
import type {
  CollectionAfterChangeHook,
  CollectionBeforeValidateHook,
  FieldHook,
  PayloadRequest,
} from 'payload';

import { idOf } from '../access/roles';

/**
 * A page's type (dynamic-pages.md §7). While the old `template` field is still there (until
 * Phase 4b), the two are kept in step: a page saved with a type gets the template of the same
 * key, and one saved with only a template (older code, imports) gets the type of that key.
 */

type Feature = (typeof PAGE_TYPE_FEATURES)[number];
type TypeInfo = { key: string; features: Feature[] };

const TEMPLATE_KEYS = ['home', 'about', 'blog', 'archive', 'insurance', 'carrier', 'legal'];

const featuresOf = (doc: Record<string, unknown>): Feature[] =>
  PAGE_TYPE_FEATURES.filter((feature) => doc[feature] === true);

/** A page type's key and features, read once per request. */
export async function pageTypeInfo(req: PayloadRequest, value: unknown): Promise<TypeInfo | null> {
  if (value && typeof value === 'object' && 'key' in value) {
    return { key: String(value.key), features: featuresOf(value as Record<string, unknown>) };
  }
  const id = idOf(value);
  if (id == null) return null;
  const cache = ((req.context.pageTypes as Map<string, Promise<TypeInfo | null>>) ??= new Map());
  let info = cache.get(String(id));
  if (!info) {
    info = req.payload
      .findByID({ collection: 'page-types', id, depth: 0, req, overrideAccess: true })
      .then((doc) => ({ key: doc.key, features: featuresOf({ ...doc }) }))
      .catch(() => null);
    cache.set(String(id), info);
  }
  return info;
}

/** Whether a page (being saved: `data`, else `originalDoc`) is of a type with this feature. */
export async function pageHasFeature(
  req: PayloadRequest,
  data: Record<string, unknown> | undefined,
  originalDoc: Record<string, unknown> | undefined,
  feature: Feature,
): Promise<boolean> {
  const type = data && 'pageType' in data ? data.pageType : originalDoc?.pageType;
  return Boolean((await pageTypeInfo(req, type))?.features.includes(feature));
}

/** Keeps `pageType` and the old `template` in step (see above). */
export const syncPageType: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  if (!data) return data;
  const pageType = 'pageType' in data ? data.pageType : originalDoc?.pageType;
  if (idOf(pageType) != null) {
    const key = (await pageTypeInfo(req, pageType))?.key;
    if (key) data.template = TEMPLATE_KEYS.includes(key) ? key : null;
    return data;
  }
  const template = data.template ?? originalDoc?.template;
  const site = idOf(data.site ?? originalDoc?.site);
  if (template && site != null) {
    const { docs } = await req.payload.find({
      collection: 'page-types',
      where: { and: [{ site: { equals: site } }, { key: { equals: template } }] },
      limit: 1,
      depth: 0,
      req,
      overrideAccess: true,
    });
    if (docs[0]) data.pageType = docs[0].id;
  }
  return data;
};

/** The page type's features, for show rules (`typeFeatures`, not stored). */
export const typeFeaturesOf: FieldHook = async ({ data, req }) =>
  data && 'pageType' in data
    ? ((await pageTypeInfo(req, data.pageType))?.features ?? [])
    : undefined;

/**
 * The page types a new site starts with: the kinds of page the platform's templates were, with
 * their behaviour and defaults (the 20261209 page_types migration gave existing sites the same).
 * Super-admins change or add to them afterwards.
 */
export const STARTER_PAGE_TYPES = [
  {
    name: 'Home',
    key: 'home',
    homepage: true,
    defaults: { pageStyle: 'home', blockContext: 'none', structuredData: 'none' },
  },
  {
    name: 'About',
    key: 'about',
    defaults: {
      pageStyle: 'about',
      schemaType: 'AboutPage',
      blockContext: 'none',
      structuredData: 'aboutPage',
    },
  },
  {
    name: 'Knowledge hub',
    key: 'blog',
    defaults: { pageStyle: 'hub', blockContext: 'none', structuredData: 'collectionPage' },
  },
  {
    name: 'Archive',
    key: 'archive',
    defaults: { pageStyle: 'archive', blockContext: 'none', structuredData: 'collectionPage' },
  },
  {
    name: 'Insurance guide',
    key: 'insurance',
    article: true,
    defaults: { pageStyle: 'article', blockContext: 'product', structuredData: 'article' },
  },
  {
    name: 'Carrier review',
    key: 'carrier',
    article: true,
    carrierReview: true,
    defaults: {
      pageStyle: 'article',
      schemaType: 'Article',
      blockContext: 'carrier',
      // An Article (its author, dates, image); the carrier's Product is added by the site.
      structuredData: 'article',
    },
  },
  {
    name: 'Legal',
    key: 'legal',
    defaults: {
      pageStyle: 'legal',
      schemaType: 'WebPage',
      blockContext: 'none',
      structuredData: 'webPage',
    },
  },
] as const;

/** Gives a new site its starter page types. */
export const createStarterPageTypes: CollectionAfterChangeHook = async ({
  doc,
  operation,
  req,
}) => {
  if (operation !== 'create') return doc;
  for (const type of STARTER_PAGE_TYPES) {
    await req.payload.create({
      collection: 'page-types',
      data: { ...type, site: doc.id },
      req,
      overrideAccess: true,
    });
  }
  return doc;
};
