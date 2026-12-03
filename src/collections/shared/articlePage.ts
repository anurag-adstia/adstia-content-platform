import { previewUrl } from "../../lib/payload/previewUrl";
import type { CollectionConfig, Field } from "payload";

import { publishedOrLoggedIn } from "../../access/publishedOrLoggedIn";
import { CONTENT_SECTION_BLOCK_SLUGS } from "../../blocks/slugs";
import {
  pageLayoutOptions,
  productTypeOptions,
  relatedCardLayoutOptions,
  relatedModeOptions,
  sectionBgColorOptions,
  sectionPaddingOptions,
} from "../../fields/options";
import { seoTab, setPublishDates, storyFields, storyTagsField } from "../../fields/page";
import { breadcrumbsField, heroSectionField, listItemsField } from "../../fields/shared";

type ArticlePageArgs = {
  slug: "insurance-pages" | "carrier-pages";
  labels: { singular: string; plural: string };
  /** Storyblok pageType value ("insurance" for both insurancePage and carrierPage). */
  pageType: string;
  /** Extra fields for the Content tab (e.g. carrier "widgetContent"). */
  extraContentFields?: Field[];
};

/** Storyblok `contentSectionWrapper` component. */
const contentSectionsField: Field = {
  name: "contentSections",
  type: "array",
  labels: { singular: "Content Section Group", plural: "Content Section Groups" },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "bgColor",
          type: "select",
          options: sectionBgColorOptions,
          admin: { width: "50%" },
        },
        {
          name: "padding",
          type: "select",
          options: sectionPaddingOptions,
          admin: { width: "50%" },
        },
      ],
    },
    {
      name: "contentSection",
      label: "Sections",
      type: "blocks",
      blocks: [],
      blockReferences: [...CONTENT_SECTION_BLOCK_SLUGS],
    },
  ],
};

/**
 * Shared config for Storyblok's `insurancePage` and `carrierPage` content types,
 * which have the same fields apart from the carrier "widgetContent".
 */
export const articlePageCollection = ({
  slug,
  labels,
  pageType,
  extraContentFields = [],
}: ArticlePageArgs): CollectionConfig => ({
  slug,
  labels,
  admin: {
    useAsTitle: "name",
    preview: (doc, { req }) => previewUrl(doc.fullSlug, req),
    defaultColumns: ["name", "fullSlug", "productType", "_status", "updatedAt"],
    group: "Content",
  },
  access: { read: publishedOrLoggedIn },
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 50 },
  hooks: { beforeChange: [setPublishDates] },
  fields: [
    ...storyFields(),
    storyTagsField,
    {
      type: "tabs",
      tabs: [
        {
          label: "Content",
          fields: [
            heroSectionField,
            breadcrumbsField,
            {
              name: "pageSection",
              label: "Page sections",
              type: "blocks",
              blocks: [],
              blockReferences: ["pageSection"],
            },
            contentSectionsField,
            ...extraContentFields,
          ],
        },
        {
          label: "Settings",
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "pageType",
                  type: "select",
                  options: [{ label: pageType, value: pageType }],
                  defaultValue: pageType,
                  admin: { width: "33%" },
                },
                {
                  name: "productType",
                  type: "select",
                  options: productTypeOptions,
                  admin: { width: "33%" },
                },
                {
                  name: "layout",
                  type: "select",
                  options: pageLayoutOptions,
                  defaultValue: "fixed-width",
                  admin: { width: "33%" },
                },
              ],
            },
            {
              type: "row",
              fields: [
                { name: "statePage", type: "checkbox", admin: { width: "50%" } },
                {
                  name: "stateList",
                  type: "text",
                  admin: { width: "50%", description: "Two-letter state code, e.g. TX" },
                },
              ],
            },
            listItemsField("tags"),
            {
              type: "row",
              fields: [
                {
                  name: "disableLastUpdated",
                  type: "checkbox",
                  admin: { width: "50%" },
                },
                {
                  name: "showLastUpdatedBelowHero",
                  type: "checkbox",
                  admin: { width: "50%" },
                },
              ],
            },
            {
              name: "lastEditorialUpdate",
              type: "date",
              admin: { date: { pickerAppearance: "dayAndTime" } },
            },
            {
              type: "row",
              fields: [
                {
                  name: "relatedMode",
                  type: "select",
                  options: relatedModeOptions,
                  defaultValue: "auto",
                  admin: { width: "50%" },
                },
                {
                  name: "relatedCardLayout",
                  type: "select",
                  options: relatedCardLayoutOptions,
                  admin: { width: "50%" },
                },
              ],
            },
            {
              name: "manualRelatedArticles",
              type: "relationship",
              relationTo: ["insurance-pages", "carrier-pages"],
              hasMany: true,
              admin: { condition: (data) => data?.relatedMode === "manual" },
            },
          ],
        },
        {
          label: "Authors",
          fields: [
            { name: "author", type: "relationship", relationTo: "authors", hasMany: true },
            { name: "editor", type: "relationship", relationTo: "authors", hasMany: true },
            { name: "reviewer", type: "relationship", relationTo: "authors", hasMany: true },
            { name: "dataReviewer", type: "relationship", relationTo: "authors", hasMany: true },
          ],
        },
        seoTab,
      ],
    },
  ],
});
