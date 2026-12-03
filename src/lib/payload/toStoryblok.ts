/* eslint-disable @typescript-eslint/no-explicit-any -- walks untyped CMS JSON (Payload docs, Lexical, Storyblok) */
/**
 * Converts Payload documents into Storyblok-shaped stories, so the existing frontend
 * components (written against Storyblok's JSON) render Payload content unchanged.
 *
 * This is the reverse of docs/storyblok-to-payload.md. It walks each document using the
 * collection's own field config, so new fields are picked up automatically; only the
 * Storyblok-specific shapes (component names, links, assets, plugins, tables) are special-cased.
 */
import type { Block, CollectionSlug, Field, FlattenedBlock, Payload } from "payload";

import { lexicalToStoryblok } from "./lexicalToStoryblok";

export type StoryblokStory = {
  id: number | string;
  uuid: string;
  name: string;
  slug: string;
  full_slug: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  first_published_at: string | null;
  tag_list: string[];
  is_startpage: boolean;
  content: Record<string, any>;
};

type Ctx = {
  payload: Payload;
  /** Storyblok component name of the object being converted (for field-name lookups). */
  component: string;
  /** Relationship hops so far, to stop resolving relations recursively. */
  depth: number;
};

/** Collections that are pages on the site, in lookup priority order. */
export const PAGE_COLLECTIONS = [
  "insurance-pages",
  "carrier-pages",
  "legal-pages",
  "pages",
  "authors",
] as const satisfies CollectionSlug[];

const CONTENT_TYPES: Record<string, string> = {
  "insurance-pages": "insurancePage",
  "carrier-pages": "carrierPage",
  "legal-pages": "legalPage",
  authors: "author",
};

const PAGE_TYPE_CONTENT_TYPES: Record<string, string> = {
  home: "homePage",
  about: "aboutPage",
  blog: "knowledgePage",
  archive: "archivePage",
};

/** Story-level fields that live outside `content` in Storyblok. */
const STORY_FIELDS = new Set([
  "name",
  "slug",
  "fullSlug",
  "storyblokUuid",
  "firstPublishedAt",
  "publishedAt",
  "storyTags",
]);

/** Storyblok component name for items of single-type arrays, by "<component>.<field>" or "*.<field>". */
const ARRAY_ITEM_COMPONENTS: Record<string, string> = {
  "accordian.accordianItem": "accordianItem",
  "faq.faqItem": "faqItem",
  "tabs.items": "tabsItem",
  "chartBarHorizontal.items": "chartBarRow",
  "chartBarGrouped.items": "chartBarGroupedRow",
  "chartCircle.items": "chartChartRow",
  "breadcrumbs.items": "breadcrumb_item",
  "cardsWrapper.cards": "card",
  "illustratedCard.illustratedCardItem": "illustratedCardItem",
  "logoCarousel.logoCarouselItem": "carouselItem",
  "ctaBox.trustItems": "trustItems",
  "simpleTable.columns": "tableColumn",
  "simpleTable.rows": "tableRow",
  "heroSection.heroHighlights": "heroHighlight",
  "sectionsWrapper.sectionWrapper": "sections",
  "navItem.megaMenu": "megaMenuItem",
  "megaMenuItem.Columns": "menuColumn",
  "megaMenuItem.promo": "menuPromo",
  "footerBlocks.footerItemBlocks": "menuColumn",
  "footerBlocks.footerLegalMenu": "navLinkItem",
  "menuColumn.links": "navLinkItem",
  "*.form": "zipcodeForm",
  "*.tags": "listItem",
  "*.pros": "listItem",
  "*.cons": "listItem",
  "*.bestForTags": "listItem",
  "*.sameAsBlock": "listItem",
  "*.contentSections": "contentSectionWrapper",
  "*.aboutSections": "sectionsWrapper",
  "*.articleListing": "listarticle",
  "*.mainMenu": "navItem",
  "*.contactPointBlock": "contactPoint",
  "*.founderBlock": "personSchema",
};

/** Field names that were renamed in Payload. */
const OUTPUT_NAMES: Record<string, string> = {
  "aboutPage.aboutSections": "sections",
};

/** Groups that are single-component slots in Storyblok (a bloks field with one item). */
const GROUP_AS_BLOK: Record<string, string> = {
  heroSection: "heroSection",
  breadcrumbs: "breadcrumbs",
  widgetContent: "driverFeel",
  tagArchive: "tagArchive",
  mainFooter: "footerBlocks",
};

/** Storyblok resolves these relations to full stories (resolve_relations); others stay UUIDs. */
const RESOLVED_RELATIONS = new Set([
  "author",
  "editor",
  "reviewer",
  "dataReviewer",
  "carrierReference",
]);

/** Block slugs that map to a different Storyblok component name. */
const BLOCK_COMPONENTS: Record<string, string> = {
  nestedContentSection: "contentSection",
};

const lookup = <T>(map: Record<string, T>, component: string, name: string): T | undefined =>
  map[`${component}.${name}`] ?? map[`*.${name}`];

export const docUuid = (doc: any, collection: string) =>
  doc?.storyblokUuid || `payload-${collection}-${doc?.id}`;

/** Path on the site for a page document. */
export const docPath = (fullSlug?: string | null) =>
  !fullSlug || fullSlug === "home" ? "/" : `/${fullSlug}`;

/* ------------------------------------------------------------------ values */

const asset = (media: any) => {
  if (!media || typeof media !== "object") {
    return { id: null, filename: "", alt: "", title: "", name: "", fieldtype: "asset" };
  }
  return {
    id: media.storyblokAssetId ?? media.id,
    filename: media.url ?? "",
    alt: media.alt ?? "",
    title: media.title ?? "",
    name: media.filename ?? "",
    focus: null,
    is_external_url: false,
    meta_data: {},
    fieldtype: "asset",
  };
};

const multilink = (link: any) => {
  const target = link?.newTab ? "_blank" : undefined;
  const anchor = link?.anchor || undefined;
  if (link?.type === "custom") {
    const url = link.url ?? "";
    return {
      id: "",
      url,
      cached_url: url,
      linktype: "url",
      fieldtype: "multilink",
      target,
      anchor,
    };
  }
  const ref = link?.reference;
  const doc = ref && typeof ref.value === "object" ? ref.value : null;
  const slug = doc?.fullSlug ?? "";
  return {
    id: doc ? docUuid(doc, ref.relationTo) : "",
    url: "",
    cached_url: slug,
    linktype: "story",
    fieldtype: "multilink",
    story: doc
      ? { name: doc.name, full_slug: slug, uuid: docUuid(doc, ref.relationTo) }
      : undefined,
    target,
    anchor,
  };
};

const isLinkGroup = (field: Field) =>
  field.type === "group" &&
  "fields" in field &&
  flatten(field.fields).some((f) => "name" in f && f.name === "reference") &&
  flatten(field.fields).some((f) => "name" in f && f.name === "url");

const isEmptyValue = (value: unknown): boolean => {
  if (value === null || value === undefined || value === "" || value === false) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.values(value as object).every(isEmptyValue);
  return false;
};

/** Expand presentational fields (tabs, rows, collapsibles, unnamed groups) into data fields. */
function flatten(fields: Field[]): Field[] {
  return fields.flatMap((field): Field[] => {
    if (field.type === "tabs") {
      return field.tabs.flatMap((tab) =>
        "name" in tab && tab.name
          ? [{ ...tab, type: "group" } as unknown as Field]
          : flatten(tab.fields)
      );
    }
    if (field.type === "row" || field.type === "collapsible") return flatten(field.fields);
    if (field.type === "group" && !("name" in field && field.name)) return flatten(field.fields);
    if (field.type === "ui" || field.type === "join") return [];
    return [field];
  });
}

/* ------------------------------------------------------------------ walker */

const findBlock = (payload: Payload, slug: string): Block | FlattenedBlock | undefined =>
  payload.config.blocks?.find((b) => b.slug === slug);

const convertBlock = (item: any, ctx: Ctx, block?: Block | FlattenedBlock) => {
  if (!item?.blockType) return null;
  const def = block ?? findBlock(ctx.payload, item.blockType);
  if (!def) return null;
  const component = BLOCK_COMPONENTS[item.blockType] ?? item.blockType;
  return {
    _uid: item.id ?? "",
    component,
    ...convertFields(def.fields, item, { ...ctx, component }),
  };
};

const convertRichText = (value: unknown, ctx: Ctx) =>
  lexicalToStoryblok(value, (fields) => convertBlock(fields, ctx));

const convertRelationship = (field: Field & { name: string }, value: any, ctx: Ctx) => {
  const hasMany = "hasMany" in field && field.hasMany;
  const items = (hasMany ? (value ?? []) : value ? [value] : []) as any[];
  const converted = items.map((item) => {
    const isPoly = item && typeof item === "object" && "relationTo" in item && "value" in item;
    const relationTo = isPoly ? item.relationTo : (field as any).relationTo;
    const doc = isPoly ? item.value : item;
    if (!doc || typeof doc !== "object") return `payload-${relationTo}-${doc}`;
    if (RESOLVED_RELATIONS.has(field.name) && ctx.depth < 2) {
      return toStoryblokStory(ctx.payload, relationTo, doc, ctx.depth + 1);
    }
    return docUuid(doc, relationTo);
  });
  return hasMany ? converted : (converted[0] ?? "");
};

function convertValue(field: Field & { name: string }, value: any, ctx: Ctx): unknown {
  switch (field.type) {
    case "text":
    case "textarea":
    case "email":
    case "code":
    case "select":
    case "radio":
      if ("hasMany" in field && field.hasMany) return value ?? [];
      return value ?? "";
    case "date":
      return value ?? "";
    case "checkbox":
      return Boolean(value);
    case "number":
      // Storyblok stores numbers as strings.
      if ("hasMany" in field && field.hasMany) return (value ?? []).map(String);
      return value === null || value === undefined ? "" : String(value);
    case "upload":
      if ("hasMany" in field && field.hasMany) return (value ?? []).map(asset);
      return asset(value);
    case "relationship":
      return convertRelationship(field, value, ctx);
    case "richText":
      return convertRichText(value, ctx);
    case "array": {
      const component = lookup(ARRAY_ITEM_COMPONENTS, ctx.component, field.name) ?? field.name;
      return (value ?? []).map((item: any) => ({
        _uid: item.id ?? "",
        component,
        ...convertFields(field.fields, item, { ...ctx, component }),
      }));
    }
    case "blocks": {
      const refs = (field.blockReferences ?? field.blocks) as (string | Block)[];
      return (value ?? [])
        .map((item: any) => {
          const ref = refs.find((r) => (typeof r === "string" ? r : r.slug) === item.blockType);
          return convertBlock(item, ctx, typeof ref === "object" ? ref : undefined);
        })
        .filter(Boolean);
    }
    case "group": {
      const data = value ?? {};
      if (isLinkGroup(field)) return multilink(value);
      if (field.name === "carrier_config" || field.name === "carrierName") {
        return {
          _uid: "",
          plugin: "smart-carrier-select",
          carrier: data.carrier ?? "",
          vertical: data.vertical ?? "",
        };
      }
      if (field.name === "comparsionItems") {
        return {
          _uid: "",
          plugin: "carrier-comparison",
          carriers: data.carriers ?? [],
          vertical: data.vertical ?? "",
        };
      }
      if (field.name === "table_data") {
        return {
          thead: (data.thead ?? []).map((cell: any) => ({
            _uid: cell.id,
            component: "_table_head",
            value: cell.value ?? "",
          })),
          tbody: (data.tbody ?? []).map((row: any) => ({
            _uid: row.id,
            component: "_table_row",
            body: (row.body ?? []).map((cell: any) => ({
              _uid: cell.id,
              component: "_table_col",
              value: cell.value ?? "",
            })),
          })),
        };
      }
      const blokName = GROUP_AS_BLOK[field.name];
      if (blokName) {
        if (isEmptyValue(value)) return [];
        return [
          {
            _uid: `${ctx.component}-${field.name}`,
            component: blokName,
            ...convertFields(field.fields, data, { ...ctx, component: blokName }),
          },
        ];
      }
      return convertFields(field.fields, data, ctx);
    }
    default:
      return value;
  }
}

function convertFields(fields: Field[], data: Record<string, any>, ctx: Ctx, skip?: Set<string>) {
  const out: Record<string, unknown> = {};
  for (const field of flatten(fields)) {
    if (!("name" in field) || !field.name || skip?.has(field.name)) continue;
    const outName = lookup(OUTPUT_NAMES, ctx.component, field.name) ?? field.name;
    out[outName] = convertValue(field as Field & { name: string }, data?.[field.name], ctx);
  }
  return out;
}

/* ------------------------------------------------------------------ public */

export function toStoryblokStory(
  payload: Payload,
  collection: string,
  doc: Record<string, any>,
  depth = 0
): StoryblokStory {
  const collectionConfig = payload.collections[collection as CollectionSlug]?.config;
  if (!collectionConfig) throw new Error(`Unknown collection: ${collection}`);

  const component =
    collection === "pages"
      ? (PAGE_TYPE_CONTENT_TYPES[doc.pageType] ?? "page")
      : (CONTENT_TYPES[collection] ?? collection);
  const uuid = docUuid(doc, collection);

  // Authors keep `name` in their content (it is both the story name and a content field).
  const skip = new Set(STORY_FIELDS);
  if (collection === "authors") skip.delete("name");

  const fullSlug = doc.fullSlug ?? "";

  return {
    id: doc.id,
    uuid,
    name: doc.name ?? "",
    slug: doc.slug ?? "",
    full_slug: fullSlug,
    created_at: doc.createdAt,
    updated_at: doc.updatedAt,
    published_at: doc.publishedAt ?? doc.updatedAt ?? null,
    first_published_at: doc.firstPublishedAt ?? doc.createdAt ?? null,
    tag_list: doc.storyTags ?? [],
    is_startpage: false,
    content: {
      _uid: uuid,
      component,
      ...convertFields(collectionConfig.fields, doc, { payload, component, depth }, skip),
    },
  };
}
