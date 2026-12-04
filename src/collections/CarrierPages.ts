import { richText } from "../fields/richText";
import { articlePageCollection } from "./shared/articlePage";

/** Storyblok content type: carrierPage (insurance company review pages). */
export const CarrierPages = articlePageCollection({
  slug: "carrier-pages",
  labels: { singular: "Carrier Page", plural: "Carrier Pages" },
  description: "Insurance company reviews, e.g. /car-insurance/companies/geico.",
  pageType: "insurance",
  extraTabs: [
    {
      label: "Carrier review",
      description: 'The "How drivers feel" widget: description, editorial review, pros and cons.',
      fields: [
        {
          // Storyblok `driverFeel` component.
          name: "widgetContent",
          label: false,
          type: "group",
          fields: [
            richText({ name: "carrierDescription" }),
            richText({ name: "editorialReview" }),
            { name: "howDriverFeelContent", label: "How drivers feel", type: "textarea" },
            {
              name: "prosCons",
              label: "Pros & cons",
              type: "blocks",
              blocks: [],
              blockReferences: ["prosconsBlok"],
            },
            { name: "tags", type: "text" },
          ],
        },
      ],
    },
  ],
});
