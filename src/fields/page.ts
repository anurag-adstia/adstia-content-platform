import type { CollectionBeforeChangeHook, Field, Tab } from "payload";

/** Strip leading/trailing slashes and whitespace from a path or slug. */
const normalizePath = (value: unknown) =>
  typeof value === "string" ? value.trim().replace(/^\/+|\/+$/g, "") : value;

/**
 * Story-level fields that Storyblok keeps outside `content`:
 * name, slug, full_slug, uuid, first_published_at, published_at, tag_list.
 */
export const storyFields = ({ withName = true }: { withName?: boolean } = {}): Field[] => [
  ...(withName
    ? [
        {
          name: "name",
          type: "text",
          required: true,
          admin: {
            description: "Internal name (Storyblok story name). Fallback for the meta title.",
          },
        } satisfies Field,
      ]
    : []),
  {
    name: "slug",
    type: "text",
    required: true,
    index: true,
    hooks: { beforeValidate: [({ value }) => normalizePath(value)] },
    admin: { position: "sidebar", description: "Last URL segment, e.g. gap-insurance" },
  },
  {
    name: "fullSlug",
    type: "text",
    required: true,
    unique: true,
    index: true,
    hooks: { beforeValidate: [({ value }) => normalizePath(value)] },
    admin: {
      position: "sidebar",
      description:
        'Full URL path without the leading slash, e.g. car-insurance/types/gap-insurance. The homepage is "home".',
    },
  },
  {
    name: "firstPublishedAt",
    type: "date",
    admin: {
      position: "sidebar",
      date: { pickerAppearance: "dayAndTime" },
      description: "Set automatically on first publish.",
    },
  },
  {
    name: "publishedAt",
    type: "date",
    admin: {
      position: "sidebar",
      date: { pickerAppearance: "dayAndTime" },
      description: "Set automatically on every publish.",
    },
  },
  storyblokUuidField,
];

/** Original Storyblok story UUID, so the content migration can be re-run and resolve references. */
export const storyblokUuidField: Field = {
  name: "storyblokUuid",
  type: "text",
  index: true,
  admin: {
    position: "sidebar",
    readOnly: true,
    description: "Original Storyblok story UUID (set by the migration).",
  },
};

/** Story tags (Storyblok tag_list), used by archive / article listings. */
export const storyTagsField: Field = {
  name: "storyTags",
  type: "text",
  hasMany: true,
  admin: { position: "sidebar", description: 'Listing tags, e.g. "reviews".' },
};

/** metaTitle, metaDescription, seoImage, preventIndex: same names as in Storyblok. */
export const seoTab: Tab = {
  label: "SEO",
  fields: [
    { name: "metaTitle", type: "text" },
    { name: "metaDescription", type: "textarea" },
    { name: "seoImage", type: "upload", relationTo: "media" },
    {
      name: "preventIndex",
      type: "checkbox",
      label: "Prevent indexing (noindex)",
    },
  ],
};

/** Keeps firstPublishedAt / publishedAt in step with Storyblok's behaviour. */
export const setPublishDates: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (data?._status === "published") {
    const now = new Date().toISOString();
    data.publishedAt = now;
    if (!data.firstPublishedAt && !originalDoc?.firstPublishedAt) {
      data.firstPublishedAt = now;
    }
  }
  return data;
};
