import type { CollectionConfig } from 'payload';

import { siteMember } from '../access/roles';
import { ACTIVITY_ACTIONS, ACTIVITY_COLLECTIONS } from '../hooks/activity';
import { ADMIN_GROUPS } from './groups';

const nobody = () => false;

/**
 * Who changed what (studio-admin.md §7, §11). Written only by the hooks in hooks/activity.ts,
 * in the same transaction as the change; nobody can create, change or delete entries through
 * the API. Site members read their own sites' entries (the multi-tenant plugin limits them).
 */
export const Activity: CollectionConfig = {
  slug: 'activity',
  labels: { singular: 'Activity', plural: 'Activity' },
  admin: {
    useAsTitle: 'docName',
    group: ADMIN_GROUPS.admin,
    description: 'Who created, changed, published or deleted content. Written automatically.',
    defaultColumns: ['docName', 'action', 'userName', 'updatedAt'],
    pagination: { defaultLimit: 50 },
  },
  access: {
    read: siteMember,
    create: nobody,
    update: nobody,
    delete: nobody,
  },
  // The dashboard's lists, and the merge lookup of a document's latest entry.
  indexes: [
    { fields: ['site', 'updatedAt'] },
    { fields: ['user', 'updatedAt'] },
    { fields: ['docCollection', 'docId', 'updatedAt'] },
  ],
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      admin: { description: 'Empty for changes made by the system (scheduled publishing).' },
    },
    {
      name: 'userName',
      type: 'text',
      admin: { description: "The user's name at the time." },
    },
    { name: 'action', type: 'select', required: true, options: [...ACTIVITY_ACTIONS] },
    { name: 'docCollection', type: 'select', required: true, options: [...ACTIVITY_COLLECTIONS] },
    { name: 'docId', type: 'number', required: true },
    { name: 'docName', type: 'text', admin: { description: 'The name at the time.' } },
    { name: 'docPath', type: 'text', admin: { description: 'The path at the time.' } },
  ],
};
