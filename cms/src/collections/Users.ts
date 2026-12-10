import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload';

import {
  canUseAdmin,
  superAdminField,
  superAdminOnly,
  superAdminOrSelf,
  USER_ROLE_OPTIONS,
} from '../access/roles';
import { ADMIN_GROUPS } from './groups';

/** The very first account becomes a super-admin, so a fresh install is never locked out. */
const firstUserIsSuperAdmin: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data;
  const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true, req });
  if (totalDocs === 0) data.role = 'super-admin';
  return data;
};

/** `{ sites: number[], pages: number[] }`, at most 500 of each. */
export const validateFavorites = (value: unknown): true | string => {
  if (value === null || value === undefined) return true;
  if (typeof value !== 'object' || Array.isArray(value)) return 'Favourites must be an object.';
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key !== 'sites' && key !== 'pages') return `Unknown favourites list "${key}".`;
    const ids = record[key];
    if (
      !Array.isArray(ids) ||
      ids.length > 500 ||
      !ids.every((id) => Number.isSafeInteger(id) && (id as number) > 0)
    ) {
      return `Favourite ${key} must be a list of ids.`;
    }
  }
  return true;
};

/** People who log in to the CMS. Per-site roles live in `sites` (added by the multi-tenant plugin). */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'User', plural: 'Users' },
  admin: {
    useAsTitle: 'email',
    group: ADMIN_GROUPS.admin,
    description:
      'People who can log in. Give each one a role per site. Only super-admins manage users.',
    defaultColumns: ['email', 'name', 'role', 'updatedAt'],
    listSearchableFields: ['email', 'name'],
  },
  auth: true,
  access: {
    admin: canUseAdmin,
    create: superAdminOnly,
    read: superAdminOrSelf,
    update: superAdminOrSelf,
    delete: superAdminOnly,
  },
  hooks: { beforeChange: [firstUserIsSuperAdmin] },
  fields: [
    { name: 'name', type: 'text' },
    {
      // The studio's stars (docs/architecture/studio-admin.md §8). Each user changes only their
      // own (collection access: super-admins or self). Ids of deleted pages are skipped on read.
      name: 'studioFavorites',
      type: 'json',
      admin: { hidden: true },
      validate: validateFavorites,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'member',
      options: USER_ROLE_OPTIONS,
      saveToJWT: true,
      access: { create: superAdminField, update: superAdminField },
      admin: {
        position: 'sidebar',
        description:
          'Super-admins manage every site, sites and users. Members get roles per site below.',
      },
    },
  ],
};
