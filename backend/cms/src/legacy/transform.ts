/* eslint-disable @typescript-eslint/no-explicit-any -- walks untyped Storyblok JSON */
/**
 * Transform: Storyblok story content → Payload document data. Pure (no I/O): references to
 * media and other documents go through `resolvers`, and anything lossy or ambiguous is reported
 * through `warn` instead of being dropped silently.
 *
 * Walks the target collection's own field config, so field names must match Storyblok's (they
 * do: the block and page models were built from the Storyblok content). Ported from
 * affordableplans-payload (scripts/migrate-storyblok), whose docs/storyblok-to-payload.md lists
 * every difference between the two models. Changes for this platform: every page type is one
 * `pages` collection with a `template`, URLs come from folders, the Storyblok identity is kept in
 * `legacyId`, and the two settings stories fill the site's `site-settings` document.
 */
import type { Block, Field } from 'payload';

import { opensNewTab, storyblokToLexical } from './richtext';
import type { Resolvers, SnapshotStory, StoryblokAsset } from './types';
import { plainRichText, tableDataRichText } from '../blocks/tableContent';

export type TransformContext = {
  /** Every block config (config.blocks), to convert blocks by slug. */
  blocks: Block[];
  resolvers: Resolvers;
  warn: (where: string, message: string) => void;
  /** Storyblok _uids used more than once in the snapshot (see sharedUids). */
  sharedUids?: ReadonlySet<string>;
};

type Ctx = TransformContext & {
  /** Payload id for a Storyblok _uid (see idAllocator). */
  idFor: (uid: string) => string;
  /** Storyblok component of the object being converted. */
  component: string;
  /** Location for warnings, e.g. "contentSections[2].contentSection[0]". */
  path: string;
};

/* ------------------------------------------------------------------ ids */

/**
 * Storyblok _uids used more than once across the snapshot (stories copied from each other share
 * them, and some stories repeat one). Payload needs block and array-item ids to be unique.
 */
export const sharedUids = (stories: { content: unknown }[]): Set<string> => {
  const seen = new Set<string>();
  const shared = new Set<string>();
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') {
      const uid = (value as { _uid?: unknown })._uid;
      if (typeof uid === 'string' && uid) (seen.has(uid) ? shared : seen).add(uid);
      Object.values(value).forEach(walk);
    }
  };
  stories.forEach((story) => walk(story.content));
  return shared;
};

/**
 * Ids for one story: a unique _uid is kept as it is (anchors such as #reviews-<id> use it);
 * a shared one gets the story id, and a repeat within the story a counter. The same snapshot
 * always gives the same ids, so re-runs update the same rows.
 */
const idAllocator = (storyId: number | string, shared: ReadonlySet<string> = new Set()) => {
  const count = new Map<string, number>();
  return (uid: string) => {
    const n = (count.get(uid) ?? 0) + 1;
    count.set(uid, n);
    if (n === 1 && !shared.has(uid)) return uid;
    return n === 1 ? `${uid}-${storyId}` : `${uid}-${storyId}-${n}`;
  };
};

/* ------------------------------------------------------------------ mappings */

export type Target =
  | { collection: 'pages'; template: string }
  | { collection: 'authors' }
  | { settings: 'navigation' | 'organization' };

/** Storyblok content type → where its stories go. */
export const CONTENT_TYPE_TARGETS: Record<string, Target> = {
  insurancePage: { collection: 'pages', template: 'insurance' },
  carrierPage: { collection: 'pages', template: 'carrier' },
  legalPage: { collection: 'pages', template: 'legal' },
  homePage: { collection: 'pages', template: 'home' },
  aboutPage: { collection: 'pages', template: 'about' },
  knowledgePage: { collection: 'pages', template: 'blog' },
  archivePage: { collection: 'pages', template: 'archive' },
  author: { collection: 'authors' },
  siteNavigation: { settings: 'navigation' },
  'site-schema': { settings: 'organization' },
};

export const targetOf = (story: { content?: { component?: unknown } }): Target | undefined =>
  CONTENT_TYPE_TARGETS[String(story.content?.component ?? '')];

/** Key of a migrated story in `legacyId`. */
export const legacyIdOf = (story: { uuid: string }) => `storyblok:${story.uuid}`;

/** Payload fields read from a differently named Storyblok field ("<component>.<field>"). */
const INPUT_NAMES: Record<string, string | null> = {
  // The about page's sections are sectionsWrapper rows; on the homepage `sections` are blocks.
  'aboutPage.aboutSections': 'sections',
  'aboutPage.sections': null,
  // Storyblok's table field becomes the Table block's rich-text table (blocks/tableContent.ts).
  'simpleTable.table': 'table_data',
};

/** Groups that are single-component slots (a bloks field with one item) in Storyblok. */
const GROUP_AS_BLOK = new Set([
  'heroSection',
  'breadcrumbs',
  'widgetContent',
  'tagArchive',
  'mainFooter',
]);

/** Fields that are set from the story or by Payload, not from the content. */
const STORY_FIELDS = new Set([
  'id',
  'createdAt',
  'updatedAt',
  '_status',
  'name',
  'slug',
  'folder',
  'path',
  'template',
  'site',
  'source',
  'legacyId',
  'firstPublishedAt',
  'publishedAt',
  'storyTags',
]);

/** Storyblok keys that are not content. `pageType` repeats the content type and is unused. */
const META_KEYS = new Set(['_uid', 'component', '_editable', 'pageType']);

/**
 * Storyblok fields left out of the Payload model on purpose (empty everywhere, see
 * docs/storyblok-to-payload.md), and content-type fields replaced by story-level values.
 */
const IGNORED_KEYS: Record<string, Set<string>> = {
  legalPage: new Set(['Seo', 'body', 'breadcrumbs', 'contentSections']),
  author: new Set(['menuFooter']),
};

/* ------------------------------------------------------------------ helpers */

const isEmpty = (value: unknown): boolean => {
  if (value === null || value === undefined || value === '' || value === false) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.values(value as object).every(isEmpty);
  return false;
};

/** Data fields of a field list (tabs, rows, collapsibles and unnamed groups expanded). */
export function dataFields(fields: Field[]): Field[] {
  return fields.flatMap((field): Field[] => {
    if (field.type === 'tabs') {
      return field.tabs.flatMap((tab) =>
        'name' in tab && tab.name
          ? [{ ...tab, type: 'group' } as unknown as Field]
          : dataFields(tab.fields),
      );
    }
    if (field.type === 'row' || field.type === 'collapsible') return dataFields(field.fields);
    if (field.type === 'group' && !('name' in field && field.name)) return dataFields(field.fields);
    if (field.type === 'ui' || field.type === 'join') return [];
    return [field];
  });
}

const isLinkGroup = (field: Field) => {
  if (field.type !== 'group') return false;
  const names = dataFields(field.fields).map((f) => ('name' in f ? f.name : ''));
  return names.includes('reference') && names.includes('url');
};

const optionValues = (field: Field): string[] =>
  'options' in field && Array.isArray(field.options)
    ? field.options.map((o: any) => (typeof o === 'string' ? o : o.value))
    : [];

/** Storyblok dates: "2025-12-25 00:00" (UTC) or ISO. */
export const toIsoDate = (value: unknown): string | null => {
  if (typeof value !== 'string' || !value.trim()) return null;
  const v = value.trim();
  const short = /^(\d{4}-\d{2}-\d{2})(?: (\d{2}:\d{2}))?$/.exec(v);
  const date = short ? new Date(`${short[1]}T${short[2] ?? '00:00'}:00.000Z`) : new Date(v);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/** A Storyblok multilink → link group `{ type, reference, url, newTab, anchor }`. */
const convertLink = (link: any, ctx: Ctx) => {
  const newTab = opensNewTab(link?.target);
  const anchor = link?.anchor || null;
  if (!link || typeof link !== 'object') return { type: 'custom', url: null, newTab, anchor };
  if (link.linktype === 'story') {
    if (link.id) {
      const ref = ctx.resolvers.story(link.id);
      if (ref) {
        return {
          type: 'reference',
          reference: { relationTo: ref.collection, value: ref.id },
          newTab,
          anchor,
        };
      }
      const byPath = link.cached_url ? ctx.resolvers.path(link.cached_url) : undefined;
      if (byPath) {
        ctx.warn(ctx.path, `link ID not found; linked by its path (${link.cached_url})`);
        return {
          type: 'reference',
          reference: { relationTo: byPath.collection, value: byPath.id },
          newTab,
          anchor,
        };
      }
      ctx.warn(
        ctx.path,
        `link to a story that is not migrated (${link.cached_url || link.id}); kept as a URL`,
      );
    }
    const url = link.cached_url ? `/${String(link.cached_url).replace(/^\/+/, '')}` : null;
    return { type: 'custom', url, newTab, anchor };
  }
  if (link.linktype === 'email') {
    return { type: 'custom', url: link.email ? `mailto:${link.email}` : null, newTab, anchor };
  }
  return { type: 'custom', url: link.url || link.cached_url || null, newTab, anchor };
};

/* ------------------------------------------------------------------ values */

const asAsset = (value: any): StoryblokAsset | null =>
  value && typeof value === 'object' && value.filename ? value : null;

const convertUpload = (value: any, ctx: Ctx) => {
  const asset = asAsset(value);
  if (!asset) return null;
  const id = ctx.resolvers.media(asset);
  if (id === undefined) ctx.warn(ctx.path, `asset not migrated: ${asset.filename}`);
  return id ?? null;
};

const convertRelationship = (field: Field & { name: string }, value: any, ctx: Ctx) => {
  const relationTo = (field as any).relationTo as string | string[];
  const hasMany = Boolean((field as any).hasMany);
  const uuids: string[] = (Array.isArray(value) ? value : value ? [value] : [])
    .map((item: any) => (typeof item === 'string' ? item : item?.uuid))
    .filter(Boolean);
  const refs = uuids.flatMap((uuid) => {
    const ref = ctx.resolvers.story(uuid);
    const allowed = Array.isArray(relationTo) ? relationTo : [relationTo];
    if (!ref || !allowed.includes(ref.collection)) {
      ctx.warn(
        ctx.path,
        `${field.name}: reference to a story that is not migrated (${uuid}); dropped`,
      );
      return [];
    }
    return [Array.isArray(relationTo) ? { relationTo: ref.collection, value: ref.id } : ref.id];
  });
  return hasMany ? refs : (refs[0] ?? null);
};

const convertSelect = (field: Field & { name: string }, value: any, ctx: Ctx) => {
  const options = optionValues(field);
  const check = (v: unknown) => {
    if (v === '' || v === null || v === undefined) return null;
    const s = String(v);
    if (options.length && !options.includes(s)) {
      ctx.warn(ctx.path, `${field.name}: "${s}" is not an option; left empty`);
      return null;
    }
    return s;
  };
  if ((field as any).hasMany) return (Array.isArray(value) ? value : []).map(check).filter(Boolean);
  // A cleared cards style ("") renders bordered cards on Storyblok, a missing one solid cards;
  // Payload's empty value renders solid, so "" becomes "border" (design doc §8).
  if (ctx.component === 'cardsWrapper' && field.name === 'cardsStyle' && value === '') {
    return 'border';
  }
  return check(value);
};

const convertNumber = (field: Field & { name: string }, value: any, ctx: Ctx) => {
  const one = (v: unknown) => {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(typeof v === 'string' ? v.trim() : v);
    if (!Number.isFinite(n)) {
      ctx.warn(ctx.path, `${field.name}: "${String(v)}" is not a number; left empty`);
      return null;
    }
    // Storyblok stored text and showed it verbatim; flag values that would display differently.
    if (typeof v === 'string' && String(n) !== v.trim()) {
      ctx.warn(ctx.path, `${field.name}: "${v}" is stored as ${n} and will show as "${n}"`);
    }
    return n;
  };
  if ((field as any).hasMany)
    return (Array.isArray(value) ? value : []).map(one).filter((v) => v !== null);
  return one(value);
};

const convertText = (field: Field & { name: string }, value: any, ctx: Ctx) => {
  if ((field as any).hasMany) {
    return (Array.isArray(value) ? value : []).filter((v) => typeof v === 'string' && v);
  }
  if (value && typeof value === 'object' && value.plugin === 'native-color-picker') {
    // The live site never showed colour-picker values (its charts read only colour tokens and
    // fell back to their default colour), so they are dropped to keep the charts' look.
    if (value.color)
      ctx.warn(
        ctx.path,
        `${field.name}: colour picker value ${value.color} was never shown on the site; dropped`,
      );
    return null;
  }
  if (value === '' || value === null || value === undefined) return null;
  return typeof value === 'string' ? value : String(value);
};

/** One Storyblok blok → a Payload block `{ blockType, id, ...fields }`, or null. */
const convertBlok = (
  blok: any,
  ctx: Ctx,
  allowed: string[] | null,
  inRichText: boolean,
): Record<string, unknown> | null => {
  if (!blok || typeof blok !== 'object' || !blok.component) return null;
  const slug =
    inRichText && blok.component === 'contentSection' ? 'nestedContentSection' : blok.component;
  if (allowed && !allowed.includes(slug)) {
    ctx.warn(ctx.path, `"${blok.component}" is not allowed here; dropped`);
    return null;
  }
  const block = ctx.blocks.find((b) => b.slug === slug);
  if (!block) {
    ctx.warn(ctx.path, `unknown component "${blok.component}"; dropped`);
    return null;
  }
  // The Storyblok _uid becomes the block id (anchors such as #reviews-<id> use it). It goes
  // last: Payload's sanitized config gives every block an "id" field, which converts to null.
  return {
    blockType: slug,
    ...convertFields(block.fields, blok, { ...ctx, component: blok.component }),
    ...(blok._uid ? { id: ctx.idFor(blok._uid) } : {}),
  };
};

const convertRichText = (value: any, ctx: Ctx) => {
  if (!value || typeof value !== 'object' || value.type !== 'doc') return null;
  return storyblokToLexical(value, {
    convertBlok: (blok, index) =>
      convertBlok(blok, { ...ctx, path: `${ctx.path}.blok[${index}]` }, null, true),
    resolveStory: ctx.resolvers.story,
    resolvePath: ctx.resolvers.path,
    resolveMedia: ctx.resolvers.media,
    warn: (message) => ctx.warn(ctx.path, message),
  });
};

function convertValue(field: Field & { name: string }, value: any, ctx: Ctx): unknown {
  switch (field.type) {
    case 'text':
    case 'textarea':
    case 'email':
    case 'code':
      return convertText(field, value, ctx);
    case 'select':
    case 'radio':
      return convertSelect(field, value, ctx);
    case 'number':
      // Storyblok's tabs never read defaultTab (the first tab always opened); the site now
      // honours it, so it is not imported and pages keep opening the first tab (§28).
      if (ctx.component === 'tabs' && field.name === 'defaultTab') return null;
      return convertNumber(field, value, ctx);
    case 'checkbox':
      return Boolean(value);
    case 'date':
      return toIsoDate(value);
    case 'upload':
      if ((field as any).hasMany) {
        return (Array.isArray(value) ? value : [])
          .map((asset) => convertUpload(asset, ctx))
          .filter((id) => id !== null);
      }
      return convertUpload(value, ctx);
    case 'relationship':
      return convertRelationship(field, value, ctx);
    case 'richText':
      if (ctx.component === 'simpleTable' && field.name === 'table') {
        return tableDataRichText(value);
      }
      // Table and chart footnotes were plain text in Storyblok.
      if (field.name === 'footnote' && typeof value === 'string') return plainRichText(value);
      return convertRichText(value, ctx);
    case 'array':
      return (Array.isArray(value) ? value : []).map((item: any, index: number) => ({
        ...convertFields(field.fields, item ?? {}, {
          ...ctx,
          component: item?.component ?? field.name,
          path: `${ctx.path}.${field.name}[${index}]`,
        }),
        ...(item?._uid ? { id: ctx.idFor(item._uid) } : {}), // last, as in convertBlok
      }));
    case 'blocks': {
      const allowed = (field.blockReferences ?? field.blocks).map((b) =>
        typeof b === 'string' ? b : b.slug,
      );
      return (Array.isArray(value) ? value : [])
        .map((blok: any, index: number) =>
          convertBlok(
            blok,
            { ...ctx, path: `${ctx.path}.${field.name}[${index}]` },
            allowed,
            false,
          ),
        )
        .filter(Boolean);
    }
    case 'group': {
      const path = `${ctx.path}.${field.name}`;
      if (isLinkGroup(field)) return convertLink(value, { ...ctx, path });
      if (field.name === 'carrier_config' || field.name === 'carrierName') {
        return { carrier: value?.carrier || null, vertical: value?.vertical || null };
      }
      if (field.name === 'comparsionItems') {
        return {
          carriers: Array.isArray(value?.carriers) ? value.carriers : [],
          vertical: value?.vertical || null,
        };
      }
      if (GROUP_AS_BLOK.has(field.name)) {
        const items = Array.isArray(value) ? value : [];
        if (items.length > 1)
          ctx.warn(path, `${items.length} items in a one-item slot; kept the first`);
        const blok = items[0];
        return blok
          ? convertFields(field.fields, blok, { ...ctx, component: blok.component, path })
          : {};
      }
      return convertFields(field.fields, value ?? {}, { ...ctx, path });
    }
    case 'json':
      return value ?? null;
    default:
      return value;
  }
}

/** Converts the fields of one Storyblok object, and reports content the model has no field for. */
function convertFields(
  fields: Field[],
  data: Record<string, any>,
  ctx: Ctx,
  skip?: Set<string>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const read = new Set<string>();
  for (const field of dataFields(fields)) {
    if (!('name' in field) || !field.name || skip?.has(field.name)) continue;
    const key = `${ctx.component}.${field.name}`;
    const inputName = key in INPUT_NAMES ? (INPUT_NAMES[key] ?? null) : field.name;
    if (inputName === null) continue;
    read.add(inputName);
    out[field.name] = convertValue(field as Field & { name: string }, data?.[inputName], ctx);
  }
  const ignored = IGNORED_KEYS[ctx.component];
  for (const [key, value] of Object.entries(data ?? {})) {
    if (META_KEYS.has(key) || read.has(key) || skip?.has(key) || ignored?.has(key)) continue;
    if (!isEmpty(value))
      ctx.warn(ctx.path, `"${ctx.component}.${key}" has no field in Payload; dropped`);
  }
  return out;
}

/* ------------------------------------------------------------------ public */

/** Story path → `{ parentPath, slug }`; the parent path is the page's folder. */
export const splitFullSlug = (fullSlug: string) => {
  const path = fullSlug.replace(/^\/+|\/+$/g, '');
  const index = path.lastIndexOf('/');
  return index === -1
    ? { parentPath: null, slug: path || null }
    : { parentPath: path.slice(0, index), slug: path.slice(index + 1) };
};

/** Story-level fields: URL, identity and publishing dates. */
export const storyFields = (story: SnapshotStory, fields: Field[], resolvers: Resolvers) => {
  const names = new Set(dataFields(fields).map((f) => ('name' in f ? f.name : '')));
  const target = targetOf(story);
  const { parentPath, slug } = splitFullSlug(story.full_slug);
  const data: Record<string, unknown> = {
    name: story.name,
    slug,
    legacyId: legacyIdOf(story),
    source: 'migration',
    createdAt: story.created_at,
    firstPublishedAt: story.first_published_at,
    publishedAt: story.published_at ?? story.updated_at,
  };
  if (story.content?.component === 'author') data.name = story.content.name || story.name;
  if (target && 'template' in target) {
    data.template = target.template;
    // Authors live under /authors by definition; pages get the folder of their parent path.
    data.folder = parentPath ? (resolvers.folder(parentPath) ?? null) : null;
    if (target.template === 'home') data.slug = null;
  }
  if (names.has('storyTags')) data.storyTags = story.tag_list ?? [];
  // Legal pages keep their own lastUpdated (structured data reads it); the page itself shows the
  // last save time (updatedAt, set by the load step), as the live site did. Articles keep their
  // own lastEditorialUpdate the same way.
  return data;
};

/** A whole story → Payload document data for its collection (fields = the collection's fields). */
export function transformStory(story: SnapshotStory, fields: Field[], context: TransformContext) {
  const component = story.content?.component;
  const skip = new Set(STORY_FIELDS);
  const content = convertFields(
    fields,
    story.content,
    {
      ...context,
      component,
      path: story.full_slug,
      idFor: idAllocator(story.id, context.sharedUids),
    },
    skip,
  );
  return { ...content, ...storyFields(story, fields, context.resolvers) };
}

/**
 * A settings story → `site-settings` data. The navigation story fills the navigation fields, the
 * site-schema story the `organization` group (fields = the site-settings collection's fields).
 */
export function transformSettings(
  story: SnapshotStory,
  fields: Field[],
  context: TransformContext,
): Record<string, unknown> {
  const target = targetOf(story);
  if (!target || !('settings' in target)) return {};
  const top = dataFields(fields);
  const ctx: Ctx = {
    ...context,
    component: story.content?.component,
    path: story.full_slug,
    idFor: idAllocator(story.id, context.sharedUids),
  };
  if (target.settings === 'organization') {
    const group = top.find((f) => 'name' in f && f.name === 'organization');
    if (!group || group.type !== 'group') return {};
    return { organization: convertFields(group.fields, story.content, ctx) };
  }
  const navigation = top.filter(
    (f) => 'name' in f && ['logo', 'mainMenu', 'mainFooter'].includes(f.name),
  );
  return convertFields(navigation, story.content, ctx);
}
