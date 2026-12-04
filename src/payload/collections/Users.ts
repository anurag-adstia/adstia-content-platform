import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";

import { hasRole, isAdmin, isAdminField, isAdminOrSelf, ROLE_OPTIONS } from "../access/roles";
import { ADMIN_GROUPS } from "./slugs";

/** The very first account becomes an admin, so a fresh install is never locked out. */
const firstUserIsAdmin: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== "create") return data;
  const { totalDocs } = await req.payload.count({ collection: "users", req });
  if (totalDocs === 0) data.role = "admin";
  return data;
};

export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: "User", plural: "Users" },
  admin: {
    useAsTitle: "email",
    group: ADMIN_GROUPS.admin,
    description: "People who can log in to the CMS. Only admins can add users or change roles.",
    defaultColumns: ["email", "name", "role", "updatedAt"],
    listSearchableFields: ["email", "name"],
  },
  auth: true,
  access: {
    // Admin-panel access needs a role; a user without one cannot log in to the admin.
    admin: ({ req: { user } }) => hasRole(user, "admin", "editor"),
    create: isAdmin,
    read: isAdminOrSelf,
    update: isAdminOrSelf,
    delete: isAdmin,
  },
  hooks: { beforeChange: [firstUserIsAdmin] },
  fields: [
    // email and password come from `auth: true`.
    { name: "name", type: "text" },
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "editor",
      options: ROLE_OPTIONS,
      saveToJWT: true,
      access: { create: isAdminField, update: isAdminField },
      admin: {
        position: "sidebar",
        description: "Admins manage users and site settings. Editors manage content.",
      },
    },
  ],
};
