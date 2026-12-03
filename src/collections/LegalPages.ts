import { previewUrl } from "../lib/payload/previewUrl";
import type { CollectionConfig } from "payload";

import { publishedOrLoggedIn } from "../access/publishedOrLoggedIn";
import { seoTab, setPublishDates, storyFields } from "../fields/page";
import { richText } from "../fields/richText";

/**
 * Storyblok content type: legalPage (terms, privacy, editorial policy, research team...).
 * Unused legacy Storyblok fields (Seo, body, breadcrumbs, contentSections) are left out.
 */
export const LegalPages: CollectionConfig = {
  slug: "legal-pages",
  labels: { singular: "Legal Page", plural: "Legal Pages" },
  admin: {
    useAsTitle: "name",
    preview: (doc, { req }) => previewUrl(doc.fullSlug, req),
    defaultColumns: ["name", "fullSlug", "_status", "updatedAt"],
    group: "Content",
  },
  access: { read: publishedOrLoggedIn },
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 50 },
  hooks: { beforeChange: [setPublishDates] },
  fields: [
    ...storyFields(),
    {
      type: "tabs",
      tabs: [
        {
          label: "Content",
          fields: [
            { name: "title", type: "text", required: true },
            { name: "subtitle", type: "textarea" },
            {
              type: "row",
              fields: [
                {
                  name: "effectiveDate",
                  type: "date",
                  admin: { width: "50%", date: { pickerAppearance: "dayOnly" } },
                },
                {
                  name: "lastUpdated",
                  type: "date",
                  admin: { width: "50%", date: { pickerAppearance: "dayOnly" } },
                },
              ],
            },
            richText({ name: "content", blocks: "full" }),
          ],
        },
        seoTab,
      ],
    },
  ],
};
