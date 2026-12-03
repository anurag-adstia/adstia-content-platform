import { articlePageCollection } from "./shared/articlePage";

/** Storyblok content type: insurancePage. */
export const InsurancePages = articlePageCollection({
  slug: "insurance-pages",
  labels: { singular: "Insurance Page", plural: "Insurance Pages" },
  pageType: "insurance",
});
