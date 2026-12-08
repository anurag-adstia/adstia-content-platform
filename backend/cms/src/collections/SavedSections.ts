import type { CollectionConfig, FieldHook } from 'payload';

import { savedSectionAccess, siteMember, studioOnly } from '../access/roles';
import { ADMIN_GROUPS } from './groups';

/** The most a saved section may hold, as JSON (a section is a few blocks, not a page). */
export const MAX_SAVED_SECTION_BYTES = 1_000_000;

/** Set from the signed-in user when saved; never from the request. */
const savedByUser: FieldHook = ({ operation, req, value, originalDoc }) =>
  operation === 'create' ? (req.user?.id ?? null) : (originalDoc?.savedBy ?? value);

/**
 * Saved sections (studio-admin.md §19.2): a block or a list row (a Section group) kept by name
 * for the site's team to insert again. Inserting places a copy; nothing is linked.
 */
export const SavedSections: CollectionConfig = {
  slug: 'saved-sections',
  labels: { singular: 'Saved section', plural: 'Saved sections' },
  admin: {
    useAsTitle: 'name',
    group: ADMIN_GROUPS.content,
    hidden: studioOnly,
    defaultColumns: ['name', 'kind', 'summary', 'savedBy', 'updatedAt'],
  },
  access: { read: siteMember, ...savedSectionAccess },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 120 },
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: [
        { label: 'Block', value: 'block' },
        { label: 'Row', value: 'row' },
      ],
    },
    { name: 'blockType', type: 'text', admin: { description: 'For a block: its type.' } },
    {
      name: 'listShape',
      type: 'text',
      admin: { description: 'For a row: the shape of the list it fits (field names and types).' },
    },
    { name: 'listLabel', type: 'text', admin: { description: 'For a row: e.g. Section group.' } },
    { name: 'summary', type: 'text' },
    {
      name: 'data',
      type: 'json',
      required: true,
      validate: (value: unknown) => {
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          return 'A saved section holds one block or row.';
        }
        return JSON.stringify(value).length <= MAX_SAVED_SECTION_BYTES
          ? true
          : 'This section is too big to save (over 1 MB).';
      },
    },
    {
      name: 'savedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { readOnly: true },
      hooks: { beforeChange: [savedByUser] },
    },
  ],
};
