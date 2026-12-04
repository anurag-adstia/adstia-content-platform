import type { ArrayField, GlobalConfig } from "payload";

import { isAdmin } from "../access/roles";
import { rememberLiveGlobalStatus, revalidateGlobalAfterChange } from "../hooks/revalidate";
import { ADMIN_GROUPS } from "../collections/slugs";
import { linkField } from "../fields/link";
import { richText } from "../fields/richText";

/** Storyblok `navLinkItem` lists. */
const navLinksField = (name: string, label?: string, dbName?: string): ArrayField => ({
  name,
  label,
  type: "array",
  dbName,
  labels: { singular: "Link", plural: "Links" },
  fields: [{ name: "label", type: "text", required: true }, linkField({ name: "link" })],
});

/** Storyblok `menuColumn` lists. */
const menuColumnsField = (name: string, label: string, dbName: string): ArrayField => ({
  name,
  label,
  type: "array",
  dbName,
  labels: { singular: "Column", plural: "Columns" },
  fields: [{ name: "heading", type: "text" }, navLinksField("links", undefined, `${dbName}_links`)],
});

/** Storyblok story "site-navigation" (content type siteNavigation): header mega menu + footer. */
export const SiteNavigation: GlobalConfig = {
  slug: "site-navigation",
  label: "Site Navigation",
  admin: {
    group: ADMIN_GROUPS.site,
    description: "Header menu (with mega menus) and footer, shared by every page.",
  },
  access: { read: () => true, update: isAdmin },
  versions: { drafts: { autosave: false }, max: 50 },
  hooks: {
    beforeChange: [rememberLiveGlobalStatus],
    afterChange: [revalidateGlobalAfterChange],
  },
  fields: [
    { name: "logo", type: "upload", relationTo: "media" },
    {
      type: "tabs",
      tabs: [
        {
          label: "Main menu",
          fields: [
            {
              // navItem components
              name: "mainMenu",
              type: "array",
              dbName: "nav_menu", // short Postgres names (63-char identifier limit)
              labels: { singular: "Menu item", plural: "Menu items" },
              fields: [
                { name: "label", type: "text", required: true },
                linkField({ name: "link" }),
                {
                  // megaMenuItem components
                  name: "megaMenu",
                  type: "array",
                  dbName: "nav_mega",
                  maxRows: 1,
                  labels: { singular: "Mega menu", plural: "Mega menu" },
                  fields: [
                    menuColumnsField("Columns", "Columns", "nav_mega_cols"),
                    {
                      // menuPromo components
                      name: "promo",
                      type: "array",
                      dbName: "nav_mega_promo",
                      labels: { singular: "Promo", plural: "Promos" },
                      fields: [
                        { name: "title", type: "text" },
                        { name: "description", type: "textarea" },
                        { name: "image", type: "upload", relationTo: "media" },
                        { name: "ctaText", type: "text" },
                        linkField({ name: "ctaLink", label: "CTA link" }),
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: "Footer",
          fields: [
            {
              // footerBlocks component
              name: "mainFooter",
              label: "Footer",
              type: "group",
              fields: [
                { name: "logo", type: "upload", relationTo: "media" },
                menuColumnsField("footerItemBlocks", "Footer columns", "nav_footer_cols"),
                navLinksField("footerLegalMenu", "Legal menu", "nav_footer_legal"),
                richText({ name: "footerDisclaimer" }),
              ],
            },
          ],
        },
      ],
    },
  ],
};
