import { previewUrl } from "../lib/payload/previewUrl";
import type { CollectionConfig, Condition } from "payload";

import { publishedOrLoggedIn } from "../access/publishedOrLoggedIn";
import { HOME_SECTION_BLOCK_SLUGS } from "../blocks/slugs";
import {
  colTypeOptions,
  headlineSizeOptions,
  listArticleLayoutOptions,
  pageLayoutOptions,
  productTypeOptions,
  sectionBgColorOptions,
  textAlignOptions,
} from "../fields/options";
import { seoTab, setPublishDates, storyFields } from "../fields/page";
import { richText } from "../fields/richText";
import { breadcrumbsField, heroSectionField } from "../fields/shared";

/**
 * One-off page types from Storyblok, one document each today:
 *   homePage (pageType "home"), aboutPage ("about"), knowledgePage ("blog"), archivePage ("archive").
 * `pageType` picks the template; fields that only apply to one template are shown conditionally.
 */
const PAGE_TYPES = [
  { label: "Home", value: "home" },
  { label: "About", value: "about" },
  { label: "Knowledge (blog index)", value: "blog" },
  { label: "Archive (tag archive)", value: "archive" },
];

const isType =
  (...types: string[]): Condition =>
  (data) =>
    types.includes(data?.pageType);

export const Pages: CollectionConfig = {
  slug: "pages",
  labels: { singular: "Page", plural: "Pages" },
  admin: {
    useAsTitle: "name",
    preview: (doc, { req }) => previewUrl(doc.fullSlug, req),
    defaultColumns: ["name", "pageType", "fullSlug", "_status", "updatedAt"],
    group: "Content",
  },
  access: { read: publishedOrLoggedIn },
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 50 },
  hooks: { beforeChange: [setPublishDates] },
  fields: [
    ...storyFields(),
    {
      name: "pageType",
      type: "select",
      required: true,
      options: PAGE_TYPES,
      admin: { position: "sidebar" },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "Content",
          fields: [
            {
              ...heroSectionField,
              admin: { condition: isType("about", "blog", "archive") },
            },
            {
              ...breadcrumbsField,
              admin: { condition: isType("about", "blog", "archive") },
            },
            {
              // homePage.sections
              name: "sections",
              type: "blocks",
              blocks: [],
              blockReferences: [...HOME_SECTION_BLOCK_SLUGS],
              admin: { condition: isType("home") },
            },
            {
              // aboutPage.sections (sectionsWrapper > sections). Renamed from "sections" because
              // that name is taken by the homepage's blocks field in this collection.
              name: "aboutSections",
              label: "Sections",
              type: "array",
              dbName: "about_secs", // keep Postgres identifiers under 63 chars
              labels: { singular: "Section group", plural: "Section groups" },
              admin: { condition: isType("about") },
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "type",
                      type: "select",
                      options: colTypeOptions,
                      admin: { width: "33%" },
                    },
                    {
                      name: "layout",
                      type: "select",
                      options: [
                        { label: "1", value: "1" },
                        { label: "2", value: "2" },
                      ],
                      admin: { width: "33%" },
                    },
                    {
                      name: "bgColor",
                      type: "select",
                      options: sectionBgColorOptions,
                      admin: { width: "33%" },
                    },
                  ],
                },
                {
                  name: "sectionWrapper",
                  label: "Sections",
                  type: "array",
                  dbName: "about_secs_items",
                  labels: { singular: "Section", plural: "Sections" },
                  fields: [
                    { name: "headline", type: "text" },
                    {
                      type: "row",
                      fields: [
                        {
                          name: "headlineSize",
                          type: "select",
                          options: headlineSizeOptions,
                          admin: { width: "50%" },
                        },
                        {
                          name: "textAlign",
                          type: "select",
                          options: textAlignOptions,
                          admin: { width: "50%" },
                        },
                      ],
                    },
                    richText({ name: "subheadline" }),
                    richText({ name: "paragraph", blocks: "full" }),
                    { name: "image", type: "upload", relationTo: "media" },
                  ],
                },
              ],
            },
            {
              // knowledgePage.articleListing (listarticle components)
              name: "articleListing",
              type: "array",
              labels: { singular: "Article list", plural: "Article lists" },
              admin: { condition: isType("blog") },
              fields: [
                { name: "title", type: "text" },
                {
                  type: "row",
                  fields: [
                    {
                      name: "tag",
                      type: "text",
                      admin: { width: "50%", description: "Story tag to list, e.g. reviews" },
                    },
                    {
                      name: "layout",
                      type: "select",
                      options: listArticleLayoutOptions,
                      admin: { width: "50%" },
                    },
                  ],
                },
              ],
            },
            {
              // archivePage.tagArchive
              name: "tagArchive",
              type: "group",
              admin: { condition: isType("archive") },
              fields: [
                { name: "title", type: "text" },
                { name: "intro", type: "textarea" },
                {
                  type: "row",
                  fields: [
                    { name: "tag", type: "text", admin: { width: "50%" } },
                    { name: "limit", type: "number", admin: { width: "50%" } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: "Settings",
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "layout",
                  type: "select",
                  options: pageLayoutOptions,
                  defaultValue: "fixed-width",
                  admin: { width: "50%" },
                },
                {
                  name: "productType",
                  type: "select",
                  options: productTypeOptions,
                  admin: { width: "50%" },
                },
              ],
            },
          ],
        },
        seoTab,
      ],
    },
  ],
};
