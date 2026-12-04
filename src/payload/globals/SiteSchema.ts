import type { GlobalConfig } from "payload";

import { isAdmin } from "../access/roles";
import { rememberLiveGlobalStatus, revalidateGlobalAfterChange } from "../hooks/revalidate";
import { ADMIN_GROUPS } from "../collections/slugs";
import { listItemsField } from "../fields/shared";

/** Storyblok story "site-schema": Organization JSON-LD data rendered in the site <head>. */
export const SiteSchema: GlobalConfig = {
  slug: "site-schema",
  label: "Organization Schema",
  admin: {
    group: ADMIN_GROUPS.site,
    description:
      "Company details published as Organization structured data (JSON-LD) for search engines.",
  },
  access: { read: () => true, update: isAdmin },
  versions: { drafts: { autosave: false }, max: 50 },
  hooks: {
    beforeChange: [rememberLiveGlobalStatus],
    afterChange: [revalidateGlobalAfterChange],
  },
  fields: [
    {
      type: "row",
      fields: [
        { name: "name", type: "text", admin: { width: "50%" } },
        { name: "legalName", type: "text", admin: { width: "50%" } },
      ],
    },
    { name: "url", type: "text" },
    { name: "description", type: "textarea" },
    { name: "logo", type: "upload", relationTo: "media" },
    { name: "foundingDate", type: "text", admin: { description: "Year, e.g. 2025" } },
    {
      type: "collapsible",
      label: "Address",
      fields: [
        { name: "streetAddress", type: "text" },
        {
          type: "row",
          fields: [
            { name: "addressLocality", type: "text", admin: { width: "25%" } },
            { name: "addressRegion", type: "text", admin: { width: "25%" } },
            { name: "postalCode", type: "text", admin: { width: "25%" } },
            { name: "addressCountry", type: "text", admin: { width: "25%" } },
          ],
        },
      ],
    },
    {
      // contactPoint components
      name: "contactPointBlock",
      label: "Contact points",
      type: "array",
      fields: [
        {
          type: "row",
          fields: [
            { name: "contactType", type: "text", admin: { width: "50%" } },
            { name: "telephone", type: "text", admin: { width: "50%" } },
          ],
        },
        {
          type: "row",
          fields: [
            { name: "contactOption", type: "text", admin: { width: "33%" } },
            { name: "areaServed", type: "text", admin: { width: "33%" } },
            { name: "availableLanguage", type: "text", admin: { width: "33%" } },
          ],
        },
        { name: "description", type: "text" },
      ],
    },
    {
      // personSchema components
      name: "founderBlock",
      label: "Founders",
      type: "array",
      fields: [
        {
          type: "row",
          fields: [
            { name: "name", type: "text", admin: { width: "50%" } },
            { name: "jobTitle", type: "text", admin: { width: "50%" } },
          ],
        },
      ],
    },
    listItemsField("sameAsBlock", "Same as (profile URLs)"),
  ],
};
