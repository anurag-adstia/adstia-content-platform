import type { CollectionConfig } from 'payload';

import { contentAccess, studioOnly, siteMember } from '../access/roles';
import { legacyIdField } from '../fields/page';
import { validateSlug } from '../lib/paths';
import {
  moveFolderContents,
  preventDeletingNonEmptyFolder,
  resolveFolderPath,
} from '../hooks/paths';
import { activityHooks } from '../hooks/activity';
import { ADMIN_GROUPS } from './groups';
import { folderSize } from '../hooks/contentSize';

const activity = activityHooks('folders');

/**
 * The content tree. A page's URL is its folder's path + its slug, e.g. folder
 * /car-insurance/companies + slug geico = /car-insurance/companies/geico.
 * Renaming or moving a folder moves every page inside it and adds redirects.
 */
export const Folders: CollectionConfig = {
  slug: 'folders',
  labels: { singular: 'Folder', plural: 'Folders' },
  admin: {
    useAsTitle: 'name',
    group: ADMIN_GROUPS.content,
    hidden: studioOnly,
    description: 'Folders decide URLs: a page in /car-insurance gets /car-insurance/<slug>.',
    defaultColumns: ['name', 'path', 'parent', 'contentSize', 'updatedAt'],
    listSearchableFields: ['name', 'path'],
    pagination: { defaultLimit: 100 },
  },
  access: {
    read: siteMember,
    ...contentAccess,
  },
  indexes: [{ fields: ['site', 'path'], unique: true }],
  hooks: {
    beforeValidate: [resolveFolderPath],
    afterChange: [moveFolderContents, activity.afterChange],
    beforeDelete: [preventDeletingNonEmptyFolder],
    afterDelete: [activity.afterDelete],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      validate: (value: unknown) => validateSlug(value),
      admin: { description: 'URL segment. Filled in from the name when left empty.' },
    },
    {
      name: 'parent',
      type: 'relationship',
      relationTo: 'folders',
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
      admin: { description: 'Leave empty for a top-level folder.' },
    },
    {
      name: 'path',
      type: 'text',
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Generated from the parents and slug.',
      },
    },
    legacyIdField,
    {
      name: 'contentSize',
      label: 'Size',
      type: 'number',
      // Not stored: the total of the pages under the folder, worked out when folders are read.
      virtual: true,
      admin: {
        readOnly: true,
        components: { Field: false, Cell: '/admin/SizeCell#SizeCell' },
      },
      hooks: { afterRead: [folderSize] },
    },
  ],
};
