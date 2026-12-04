import type { CollectionConfig, Field, RelationshipField } from "payload";

import { CONTENT_SECTION_BLOCK_SLUGS } from "../../blocks/slugs";
import {
  pageLayoutOptions,
  productTypeOptions,
  relatedCardLayoutOptions,
  relatedModeOptions,
  sectionBgColorOptions,
  sectionPaddingOptions,
} from "../../fields/options";
import { seoTab, storyTagsField } from "../../fields/page";
import { breadcrumbsField, heroSectionField, listItemsField } from "../../fields/shared";
import { pageCollection } from "./pageCollection";

type ArticlePageArgs = {
  slug: "insurance-pages" | "carrier-pages";
  labels: { singular: string; plural: string };
  description: string;
  /** Storyblok pageType value ("insurance" for both insurancePage and carrierPage). */
  pageType: string;
  /** Extra tabs after Content (e.g. the carrier "How drivers feel" widget). */
  extraTabs?: { label: string; description?: string; fields: Field[] }[];
};

/** Storyblok `contentSectionWrapper` component. */
const contentSectionsField: Field = {
  name: "contentSections",
  label: "Content sections",
  type: "array",
  labels: { singular: "Section group", plural: "Section groups" },
  admin: {
    description:
      "The body of the page. Each group shares one background; add blocks inside it.",
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "bgColor",
          label: "Background",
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
      label: "Blocks",
      type: "blocks",
      blocks: [],
      blockReferences: [...CONTENT_SECTION_BLOCK_SLUGS],
    },
  ],
};

const authorField = (name: string, label: string, description: string): RelationshipField => ({
  name,
  label,
  type: "relationship",
  relationTo: "authors",
  hasMany: true,
  admin: { description, width: "50%" },
});

/**
 * Shared config for Storyblok's `insurancePage` and `carrierPage` content types,
 * which have the same fields apart from the carrier "widgetContent".
 *
 * Tabs: Content (what readers see) · Authors (E-E-A-T bylines) · Page settings (layout,
 * targeting, freshness, related articles) · SEO.
 */
export const articlePageCollection = ({
  slug,
  labels,
  description,
  pageType,
  extraTabs = [],
}: ArticlePageArgs): CollectionConfig =>
  pageCollection({
    slug,
    labels,
    description,
    columns: ["productType"],
    sidebarFields: [storyTagsField],
    fields: [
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
                label: "Intro sections",
                type: "blocks",
                blocks: [],
                blockReferences: ["pageSection"],
                admin: { description: "Optional sections shown above the content sections." },
              },
              contentSectionsField,
            ],
          },
          ...extraTabs,
          {
            label: "Authors",
            description: "Bylines shown on the page. Pick existing authors.",
            fields: [
              {
                type: "row",
                fields: [
                  authorField("author", "Written by", "Main author or authors."),
                  authorField("editor", "Edited by", "Editors."),
                ],
              },
              {
                type: "row",
                fields: [
                  authorField("reviewer", "Reviewed by", "Expert reviewers."),
                  authorField("dataReviewer", "Data reviewed by", "Data and fact checkers."),
                ],
              },
            ],
          },
          {
            label: "Page settings",
            fields: [
              {
                type: "collapsible",
                label: "Display",
                fields: [
                  {
                    type: "row",
                    fields: [
                      {
                        name: "productType",
                        type: "select",
                        options: productTypeOptions,
                        admin: {
                          width: "50%",
                          description: "Insurance product; picks the quiz and carrier data.",
                        },
                      },
                      {
                        name: "layout",
                        type: "select",
                        options: pageLayoutOptions,
                        defaultValue: "fixed-width",
                        admin: { width: "50%" },
                      },
                    ],
                  },
                  {
                    // Always the same per collection; kept for the renderer, not editable.
                    name: "pageType",
                    type: "select",
                    options: [{ label: pageType, value: pageType }],
                    defaultValue: pageType,
                    admin: { hidden: true },
                  },
                ],
              },
              {
                type: "collapsible",
                label: "State targeting",
                admin: { initCollapsed: true },
                fields: [
                  {
                    type: "row",
                    fields: [
                      {
                        name: "statePage",
                        label: "This is a state page",
                        type: "checkbox",
                        admin: { width: "50%" },
                      },
                      {
                        name: "stateList",
                        label: "State",
                        type: "text",
                        admin: {
                          width: "50%",
                          description: "Two-letter state code, e.g. TX. Filters carrier data.",
                          // Also shown when a value exists, so migrated data is never hidden.
                          condition: (_, siblingData) =>
                            Boolean(siblingData?.statePage || siblingData?.stateList),
                        },
                      },
                    ],
                  },
                ],
              },
              {
                type: "collapsible",
                label: "Last updated date",
                admin: { initCollapsed: true },
                fields: [
                  {
                    name: "lastEditorialUpdate",
                    type: "date",
                    admin: {
                      date: { pickerAppearance: "dayAndTime" },
                      description: "Date of the last real editorial review, shown to readers.",
                    },
                  },
                  {
                    type: "row",
                    fields: [
                      {
                        name: "disableLastUpdated",
                        label: "Hide the last updated date",
                        type: "checkbox",
                        admin: { width: "50%" },
                      },
                      {
                        name: "showLastUpdatedBelowHero",
                        label: "Show it below the hero",
                        type: "checkbox",
                        admin: { width: "50%" },
                      },
                    ],
                  },
                ],
              },
              {
                type: "collapsible",
                label: "Related articles",
                admin: { initCollapsed: true },
                fields: [
                  {
                    type: "row",
                    fields: [
                      {
                        name: "relatedMode",
                        label: "Choose articles",
                        type: "select",
                        options: relatedModeOptions,
                        defaultValue: "auto",
                        admin: { width: "50%" },
                      },
                      {
                        name: "relatedCardLayout",
                        label: "Card layout",
                        type: "select",
                        options: relatedCardLayoutOptions,
                        admin: { width: "50%" },
                      },
                    ],
                  },
                  {
                    name: "manualRelatedArticles",
                    label: "Articles",
                    type: "relationship",
                    relationTo: ["insurance-pages", "carrier-pages"],
                    hasMany: true,
                    admin: { condition: (data) => data?.relatedMode === "manual" },
                  },
                ],
              },
              {
                type: "collapsible",
                label: "Legacy (from Storyblok)",
                admin: {
                  initCollapsed: true,
                  description: "Kept from Storyblok so nothing is lost. Not shown on the site.",
                },
                fields: [listItemsField("tags")],
              },
            ],
          },
          seoTab,
        ],
      },
    ],
  });
