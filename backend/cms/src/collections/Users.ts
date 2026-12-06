import type { CollectionConfig } from 'payload';

/** Editors. Roles and per-site access arrive in phase 1. */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  fields: [
    {
      name: 'name',
      type: 'text',
    },
  ],
};
