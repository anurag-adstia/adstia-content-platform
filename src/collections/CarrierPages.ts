import { richText } from "../fields/richText";
import { articlePageCollection } from "./shared/articlePage";

/** Storyblok content type: carrierPage (insurance company review pages). */
export const CarrierPages = articlePageCollection({
  slug: "carrier-pages",
  labels: { singular: "Carrier Page", plural: "Carrier Pages" },
  pageType: "insurance",
  extraContentFields: [
    {
      // Storyblok `driverFeel` component.
      name: "widgetContent",
      label: "How drivers feel",
      type: "group",
      fields: [
        richText({ name: "carrierDescription" }),
        richText({ name: "editorialReview" }),
        { name: "howDriverFeelContent", type: "textarea" },
        { name: "prosCons", type: "blocks", blocks: [], blockReferences: ["prosconsBlok"] },
        { name: "tags", type: "text" },
      ],
    },
  ],
});
