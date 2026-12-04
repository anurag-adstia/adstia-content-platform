import type { Access, FieldAccess, PayloadRequest } from "payload";

/**
 * Admin roles.
 *
 * - admin:  everything, including users, site settings and deleting content.
 * - editor: creates, edits and publishes pages, authors and media. Cannot delete them,
 *           cannot change site settings, cannot manage users.
 *
 * A restricted "ai-agent" role (drafts only) is planned for AI page generation; see
 * docs/architecture/payload-migration-design.md §4.4.
 */
export const ROLES = ["admin", "editor"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_OPTIONS: { label: string; value: Role }[] = [
  { label: "Admin", value: "admin" },
  { label: "Editor", value: "editor" },
];

type MaybeUser = PayloadRequest["user"];

export const hasRole = (user: MaybeUser, ...roles: Role[]): boolean =>
  Boolean(user && "role" in user && roles.includes(user.role as Role));

/** Admins only. */
export const isAdmin: Access = ({ req: { user } }) => hasRole(user, "admin");

/** Anyone who works on content: admins and editors. */
export const isStaff: Access = ({ req: { user } }) => hasRole(user, "admin", "editor");

/** Admins see and edit every user; everyone else only themselves. */
export const isAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (hasRole(user, "admin")) return true;
  return { id: { equals: user.id } };
};

/** Field-level: only admins may set or change this field (e.g. a user's role). */
export const isAdminField: FieldAccess = ({ req: { user } }) => hasRole(user, "admin");
