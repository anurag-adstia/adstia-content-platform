import type { CollectionConfig, Field } from "payload";

import { publishedOrLoggedIn } from "../../access/publishedOrLoggedIn";
import { isAdmin, isStaff } from "../../access/roles";
import {
  nameField,
  publishingFields,
  requireUrlOnPublish,
  resolvePageUrl,
  setPublishDates,
  storyblokUuidField,
  urlFields,
} from "../../fields/page";
import {
  rememberLiveStatus,
  revalidatePagesAfterChange,
  revalidatePagesAfterDelete,
} from "../../hooks/revalidate";
import { previewUrl } from "../../utils/previewUrl";
import { ADMIN_GROUPS, type PageCollectionSlug } from "../slugs";

type PageCollectionArgs = {
  slug: PageCollectionSlug;
  labels: { singular: string; plural: string };
  /** One line shown above the list view, telling editors what belongs here. */
  description: string;
  group?: (typeof ADMIN_GROUPS)[keyof typeof ADMIN_GROUPS];
  /** List view columns after the name. */
  columns?: string[];
  /** Overrides the name field's help text (e.g. for authors, where the name is shown on the site). */
  nameDescription?: string;
  /** Prefilled parent path for new documents, e.g. "authors". */
  defaultParentPath?: string;
  /** Sidebar fields shown under the URL (e.g. page type, listing tags). */
  sidebarFields?: Field[];
  /** The main form: usually one `tabs` field. */
  fields: Field[];
};

/**
 * Everything a page collection shares: name and URL handling, drafts with autosave, live
 * preview, publish dates, role-based access, list view settings and migration bookkeeping.
 * Each collection only describes its own content.
 */
export const pageCollection = ({
  slug,
  labels,
  description,
  group = ADMIN_GROUPS.pages,
  columns = [],
  nameDescription,
  defaultParentPath,
  sidebarFields = [],
  fields,
}: PageCollectionArgs): CollectionConfig => ({
  slug,
  labels,
  admin: {
    useAsTitle: "name",
    group,
    description,
    defaultColumns: ["name", "fullSlug", ...columns, "_status", "updatedAt"],
    listSearchableFields: ["name", "fullSlug"],
    pagination: { defaultLimit: 50 },
    preview: (doc, { req }) => previewUrl(doc.fullSlug, req),
  },
  access: {
    read: publishedOrLoggedIn,
    create: isStaff,
    update: isStaff,
    delete: isAdmin,
    readVersions: isStaff,
  },
  versions: { drafts: { autosave: { interval: 800 } }, maxPerDoc: 50 },
  hooks: {
    beforeValidate: [resolvePageUrl(slug)],
    beforeChange: [requireUrlOnPublish(slug), setPublishDates, rememberLiveStatus],
    afterChange: [revalidatePagesAfterChange],
    afterDelete: [revalidatePagesAfterDelete],
  },
  fields: [
    nameDescription
      ? { ...nameField, admin: { ...nameField.admin, description: nameDescription } }
      : nameField,
    ...urlFields({ defaultParentPath }),
    ...sidebarFields,
    ...fields,
    ...publishingFields,
    storyblokUuidField,
  ],
});
