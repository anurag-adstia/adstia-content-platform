import { linkField } from "../fields/link";
import { relatedCardLayoutOptions } from "../fields/options";
import { richText } from "../fields/richText";
import { pageCollection } from "./shared/pageCollection";
import { ADMIN_GROUPS } from "./slugs";

/** Storyblok content type: author (profile pages under /authors). */
export const Authors = pageCollection({
  slug: "authors",
  labels: { singular: "Author", plural: "Authors" },
  description: "Writers, editors and reviewers. Each one has a public profile page.",
  group: ADMIN_GROUPS.people,
  columns: ["jobTitle"],
  nameDescription: "Full name, as shown on the site. Also the default URL slug.",
  defaultParentPath: "authors",
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Profile",
          fields: [
            {
              type: "row",
              fields: [
                { name: "jobTitle", type: "text", admin: { width: "50%" } },
                {
                  name: "profileImage",
                  type: "upload",
                  relationTo: "media",
                  admin: { width: "50%" },
                },
              ],
            },
            richText({
              name: "shortBio",
              admin: { description: "One or two sentences, shown in author boxes on articles." },
            }),
            richText({
              name: "fullBio",
              admin: { description: "Shown on the author's profile page." },
            }),
            richText({ name: "credentials" }),
            richText({ name: "expertise", blocks: "full" }),
          ],
        },
        {
          label: "Links & settings",
          fields: [
            {
              type: "row",
              fields: [
                {
                  ...linkField({ name: "linkedInURL", label: "LinkedIn URL" }),
                  admin: { width: "50%" },
                },
                {
                  ...linkField({ name: "twitterURL", label: "Twitter / X URL" }),
                  admin: { width: "50%" },
                },
              ],
            },
            {
              name: "relatedArticleLayout",
              label: "Article list layout",
              type: "select",
              options: relatedCardLayoutOptions,
              defaultValue: "list",
              admin: { description: "How the author's articles are listed on the profile page." },
            },
          ],
        },
      ],
    },
  ],
});
