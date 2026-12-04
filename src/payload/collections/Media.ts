import type { CollectionConfig } from "payload";

import { isAdmin, isStaff } from "../access/roles";
import { revalidateMediaAfterChange, revalidateMediaAfterDelete } from "../hooks/revalidate";
import { ADMIN_GROUPS } from "./slugs";

export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Media", plural: "Media" },
  admin: {
    group: ADMIN_GROUPS.media,
    description: "Images and files used on the site.",
    useAsTitle: "filename",
    defaultColumns: ["filename", "alt", "mimeType", "updatedAt"],
    listSearchableFields: ["filename", "alt", "title"],
    pagination: { defaultLimit: 50 },
  },
  access: {
    read: () => true,
    create: isStaff,
    update: isStaff,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [revalidateMediaAfterChange],
    afterDelete: [revalidateMediaAfterDelete],
  },
  upload: {
    mimeTypes: ["image/*", "application/pdf"],
    focalPoint: true,
    displayPreview: true,
  },
  fields: [
    {
      name: "alt",
      label: "Alt text",
      type: "text",
      // Required for new uploads (accessibility and SEO). The Storyblok migration sets
      // `context.migration`, because many Storyblok assets have no alt text and must still import.
      validate: (value: unknown, { req }: { req: { context?: Record<string, unknown> } }) =>
        req.context?.migration || (typeof value === "string" && value.trim())
          ? true
          : "Describe the image for screen readers and search engines.",
      admin: { description: 'What the image shows, e.g. "GEICO logo". Not "image of…".' },
    },
    { name: "title", type: "text", admin: { description: "Optional tooltip text." } },
    {
      name: "storyblokAssetId",
      label: "Storyblok asset ID",
      type: "number",
      index: true,
      admin: {
        readOnly: true,
        position: "sidebar",
        condition: (data) => Boolean(data?.storyblokAssetId),
        description: "Set by the Storyblok migration.",
      },
    },
  ],
};
