import { articlePageCollection } from "./shared/articlePage";

/** Storyblok content type: insurancePage. */
export const InsurancePages = articlePageCollection({
  slug: "insurance-pages",
  labels: { singular: "Insurance Page", plural: "Insurance Pages" },
  description: "Guides and explainers, e.g. car insurance types, coverage and state guides.",
  pageType: "insurance",
});
