import { ValidationError } from "payload";
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeValidateHook,
  Field,
  Tab,
  TextField,
} from "payload";

import { PAGE_COLLECTION_SLUGS, type PageCollectionSlug } from "../collections/slugs";

/** Strip whitespace and leading/trailing slashes from a path. Empty becomes null. */
export const normalizePath = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const path = value.trim().replace(/^\/+|\/+$/g, "");
  return path || null;
};

/** "Gap Insurance: What's Covered?" → "gap-insurance-whats-covered" */
export const slugify = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const slug = value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip accents
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || null;
};

const joinPath = (parentPath: string | null, slug: string | null) =>
  slug ? (parentPath ? `${parentPath}/${slug}` : slug) : null;

// ---------------------------------------------------------------------------------------------
// Fields
// ---------------------------------------------------------------------------------------------

/** Internal document name. Also the default for the slug and the fallback meta title. */
export const nameField: TextField = {
  name: "name",
  type: "text",
  required: true,
  admin: {
    description: "Used in the CMS, as the default URL slug and as the fallback meta title.",
  },
  hooks: { beforeDuplicate: [({ value }) => (value ? `${value} (copy)` : value)] },
};

/**
 * URL fields, shown together in the sidebar. Editors set `parentPath` and `slug`;
 * `fullSlug` (the stored URL path the site looks pages up by) is always computed from them
 * by `resolvePageUrl`, so the two can never drift apart.
 */
export const urlFields = ({ defaultParentPath }: { defaultParentPath?: string } = {}): Field[] => [
  {
    type: "collapsible",
    label: "URL",
    admin: { position: "sidebar", initCollapsed: false },
    fields: [
      {
        name: "parentPath",
        type: "text",
        defaultValue: defaultParentPath,
        admin: {
          description: 'Folder the page lives in, e.g. "car-insurance/types". Empty for top level.',
        },
      },
      {
        name: "slug",
        type: "text",
        index: true,
        validate: (value: unknown) =>
          typeof value === "string" && /[\s/]/.test(value.trim().replace(/^\/+|\/+$/g, ""))
            ? 'The slug is one URL segment: no spaces or "/". Put folders in Parent path.'
            : true,
        admin: { description: "Last part of the URL. Filled in from the name when left empty." },
        hooks: { beforeDuplicate: [({ value }) => (value ? `${value}-copy` : value)] },
      },
      {
        name: "fullSlug",
        label: "URL path",
        type: "text",
        unique: true,
        index: true,
        admin: {
          readOnly: true,
          description: 'Generated: parent path + slug. The homepage is "home".',
        },
        hooks: { beforeDuplicate: [() => null] },
      },
    ],
  },
];

/** Publish timestamps (Storyblok first_published_at / published_at), maintained by a hook. */
export const publishingFields: Field[] = [
  {
    type: "collapsible",
    label: "Publishing",
    admin: { position: "sidebar", initCollapsed: true },
    fields: [
      {
        name: "firstPublishedAt",
        type: "date",
        admin: {
          readOnly: true,
          date: { pickerAppearance: "dayAndTime" },
          description: "Set on first publish.",
        },
      },
      {
        name: "publishedAt",
        label: "Last published at",
        type: "date",
        admin: {
          readOnly: true,
          date: { pickerAppearance: "dayAndTime" },
          description: "Set on every publish.",
        },
      },
    ],
  },
];

/**
 * Original Storyblok story UUID. Set by the content migration so it can be re-run and can
 * resolve references. Hidden from editors unless it has a value.
 */
export const storyblokUuidField: Field = {
  name: "storyblokUuid",
  label: "Storyblok UUID",
  type: "text",
  index: true,
  admin: {
    position: "sidebar",
    readOnly: true,
    condition: (data) => Boolean(data?.storyblokUuid),
    description: "Set by the Storyblok migration.",
  },
  hooks: { beforeDuplicate: [() => null] },
};

/** Story tags (Storyblok tag_list), used by the knowledge, archive and author listings. */
export const storyTagsField: Field = {
  name: "storyTags",
  label: "Listing tags",
  type: "text",
  hasMany: true,
  admin: {
    position: "sidebar",
    description: 'Puts the page in tag listings and archives, e.g. "reviews".',
  },
};

const SEO_TITLE = "Shown in search results and browser tabs. Aim for 50–60 characters.";
const SEO_DESCRIPTION = "Shown under the title in search results. Aim for 120–160 characters.";

/** metaTitle, metaDescription, seoImage, preventIndex: same names as in Storyblok. */
export const seoTab: Tab = {
  label: "SEO",
  description: "How the page appears in search engines and when shared.",
  fields: [
    {
      name: "metaTitle",
      type: "text",
      admin: { description: `${SEO_TITLE} Falls back to the name.` },
    },
    { name: "metaDescription", type: "textarea", admin: { description: SEO_DESCRIPTION } },
    {
      name: "seoImage",
      label: "Social share image",
      type: "upload",
      relationTo: "media",
      admin: { description: "Used when the page is shared. 1200 × 630 px works best." },
    },
    {
      name: "preventIndex",
      type: "checkbox",
      label: "Hide from search engines (noindex)",
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------------------------

/**
 * Computes `slug` (from the name when empty) and `fullSlug` (parent path + slug), then makes
 * sure no other page on the site, in any page collection, already uses that URL.
 */
export const resolvePageUrl =
  (collection: PageCollectionSlug): CollectionBeforeValidateHook =>
  async ({ data, originalDoc, req }) => {
    if (!data) return data;

    const pick = <K extends string>(key: K) => (key in data ? data[key] : originalDoc?.[key]);

    const parentPath = normalizePath(pick("parentPath"));
    const slug = normalizePath(pick("slug")) ?? slugify(pick("name"));
    const fullSlug = joinPath(parentPath, slug);

    data.parentPath = parentPath;
    data.slug = slug;
    data.fullSlug = fullSlug;

    if (!fullSlug) return data;

    const ownId = originalDoc?.id;
    const clashes = await Promise.all(
      PAGE_COLLECTION_SLUGS.map(async (other) => {
        const { docs } = await req.payload.find({
          collection: other,
          where:
            other === collection && ownId !== undefined
              ? { and: [{ fullSlug: { equals: fullSlug } }, { id: { not_equals: ownId } }] }
              : { fullSlug: { equals: fullSlug } },
          draft: true,
          depth: 0,
          limit: 1,
          pagination: false,
          overrideAccess: true,
          req,
        });
        return docs[0] ? { other, doc: docs[0] as { name?: string } } : null;
      })
    );

    const clash = clashes.find(Boolean);
    if (clash) {
      const owner = req.payload.collections[clash.other]?.config.labels.singular;
      const ownerLabel = typeof owner === "string" ? owner : clash.other;
      throw new ValidationError({
        collection,
        errors: [
          {
            path: "slug",
            message: `/${fullSlug} is already used by the ${ownerLabel} "${clash.doc.name ?? "untitled"}".`,
          },
        ],
      });
    }

    return data;
  };

/** Keeps firstPublishedAt / publishedAt in step with Storyblok's behaviour. */
export const setPublishDates: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (data?._status === "published") {
    const now = new Date().toISOString();
    // The Storyblok migration brings each story's own publish date.
    data.publishedAt = req.context?.migration && data.publishedAt ? data.publishedAt : now;
    if (!data.firstPublishedAt && !originalDoc?.firstPublishedAt) {
      data.firstPublishedAt = now;
    }
  }
  return data;
};

/** A published page must have a URL. Drafts may be saved without one while being written. */
export const requireUrlOnPublish =
  (collection: PageCollectionSlug): CollectionBeforeChangeHook =>
  ({ data }) => {
    if (data?._status === "published" && !data.fullSlug) {
      throw new ValidationError({
        collection,
        errors: [{ path: "slug", message: "Add a name or slug before publishing." }],
      });
    }
    return data;
  };
