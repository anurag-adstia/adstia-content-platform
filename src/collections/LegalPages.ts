import { seoTab } from "../fields/page";
import { richText } from "../fields/richText";
import { pageCollection } from "./shared/pageCollection";

/**
 * Storyblok content type: legalPage (terms, privacy, editorial policy, research team...).
 * Unused legacy Storyblok fields (Seo, body, breadcrumbs, contentSections) are left out.
 */
export const LegalPages = pageCollection({
  slug: "legal-pages",
  labels: { singular: "Legal Page", plural: "Legal Pages" },
  description: "Terms, privacy policy, editorial policy and other policy pages.",
  fields: [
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
});
