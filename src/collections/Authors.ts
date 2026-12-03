import { previewUrl } from "../lib/payload/previewUrl";
import type { CollectionConfig } from "payload";

import { publishedOrLoggedIn } from "../access/publishedOrLoggedIn";
import { linkField } from "../fields/link";
import { relatedCardLayoutOptions } from "../fields/options";
import { setPublishDates, storyFields } from "../fields/page";
import { richText } from "../fields/richText";

/** Storyblok content type: author (stories under /authors). */
export const Authors: CollectionConfig = {
  slug: "authors",
  labels: { singular: "Author", plural: "Authors" },
  admin: {
    useAsTitle: "name",
    preview: (doc, { req }) => previewUrl(doc.fullSlug, req),
    defaultColumns: ["name", "jobTitle", "fullSlug", "_status"],
    group: "Content",
  },
  access: { read: publishedOrLoggedIn },
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 50 },
  hooks: { beforeChange: [setPublishDates] },
  fields: [
    // The author's `name` doubles as the story name, so storyFields skips its own name field.
    { name: "name", type: "text", required: true },
    ...storyFields({ withName: false }),
    { name: "jobTitle", type: "text" },
    { name: "profileImage", type: "upload", relationTo: "media" },
    richText({ name: "shortBio" }),
    richText({ name: "fullBio" }),
    richText({ name: "credentials" }),
    richText({ name: "expertise", blocks: "full" }),
    {
      type: "row",
      fields: [
        { ...linkField({ name: "linkedInURL", label: "LinkedIn URL" }), admin: { width: "50%" } },
        { ...linkField({ name: "twitterURL", label: "Twitter / X URL" }), admin: { width: "50%" } },
      ],
    },
    {
      name: "relatedArticleLayout",
      type: "select",
      options: relatedCardLayoutOptions,
      defaultValue: "list",
    },
  ],
};
