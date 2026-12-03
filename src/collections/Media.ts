import type { CollectionConfig } from "payload";

export const Media: CollectionConfig = {
  slug: "media",
  admin: { group: "Content" },
  access: {
    read: () => true,
  },
  fields: [
    {
      // Optional: many Storyblok assets have no alt text, and the migration must not fail on them.
      name: "alt",
      type: "text",
    },
    { name: "title", type: "text" },
    {
      name: "storyblokAssetId",
      type: "number",
      index: true,
      admin: { readOnly: true, description: "Original Storyblok asset id (set by the migration)." },
    },
  ],
  upload: true,
};
