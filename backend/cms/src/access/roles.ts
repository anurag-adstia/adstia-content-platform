import type { Access, FieldAccess, PayloadRequest, Where } from 'payload';

/**
 * Roles.
 *
 * Global role on the user:
 * - super-admin: every site, sites and users management.
 * - member:      only the sites listed on the user, with one role per site.
 *
 * Role per site (user.sites[].role):
 * - site-admin: content + site settings + redirects; can delete.
 * - editor:     creates, edits and publishes content; cannot delete or change site settings.
 * - reviewer:   reads everything on the site (approvals arrive with the workflow, phase 5).
 *
 * The multi-tenant plugin additionally limits non-super-admins to documents of their own sites.
 */
export const USER_ROLES = ['super-admin', 'member'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SITE_ROLES = ['site-admin', 'editor', 'reviewer'] as const;
export type SiteRole = (typeof SITE_ROLES)[number];

export const USER_ROLE_OPTIONS = [
  { label: 'Super admin', value: 'super-admin' },
  { label: 'Member', value: 'member' },
] satisfies { label: string; value: UserRole }[];

export const SITE_ROLE_OPTIONS = [
  { label: 'Site admin', value: 'site-admin' },
  { label: 'Editor', value: 'editor' },
  { label: 'Reviewer', value: 'reviewer' },
] satisfies { label: string; value: SiteRole }[];

type Id = number | string;
type MaybeUser = PayloadRequest['user'];

interface UserShape {
  id?: Id;
  collection?: string;
  role?: string | null;
  sites?: { site?: Id | { id: Id } | null; role?: string | null }[] | null;
}

const asUser = (user: MaybeUser): UserShape | null =>
  user && user.collection === 'users' ? (user as unknown as UserShape) : null;

export const idOf = (value: unknown): Id | null => {
  if (typeof value === 'number' || typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'id' in value) return (value as { id: Id }).id;
  return null;
};

export const isSuperAdminUser = (user: MaybeUser): boolean => asUser(user)?.role === 'super-admin';

/**
 * Content collections are edited in the studio, as in Storyblok: Payload's own screens for them
 * are hidden from everyone but super-admins, who keep them for repairs.
 */
export const studioOnly = ({ user }: { user: unknown }): boolean =>
  (user as { role?: unknown } | null)?.role !== 'super-admin';

/** IDs of the sites where the user has one of the given roles. */
export const sitesWithRole = (user: MaybeUser, roles: readonly SiteRole[] = SITE_ROLES): Id[] => {
  const sites = asUser(user)?.sites ?? [];
  return sites
    .filter((row) => roles.includes(row.role as SiteRole))
    .map((row) => idOf(row.site))
    .filter((id): id is Id => id !== null);
};

const sameId = (a: Id, b: Id) => String(a) === String(b);

const EDIT_ROLES = ['site-admin', 'editor'] as const satisfies readonly SiteRole[];
const ADMIN_ROLES = ['site-admin'] as const satisfies readonly SiteRole[];

// ------------------------------------------------------------------------------------------
// Collection access
// ------------------------------------------------------------------------------------------

/** Can open the admin panel: super-admins and anyone with a role on at least one site. */
export const canUseAdmin = ({ req: { user } }: { req: PayloadRequest }): boolean =>
  isSuperAdminUser(user) || sitesWithRole(user).length > 0;

export const superAdminOnly: Access = ({ req: { user } }) => isSuperAdminUser(user);

/** Anyone logged in to the site sees drafts; the public API only sees published documents. */
export const publishedOrMember: Access = ({ req: { user } }) =>
  user ? true : { _status: { equals: 'published' } };

export const anyone: Access = () => true;

/** Logged-in site members (any role); the plugin limits them to their own sites. */
export const siteMember: Access = ({ req: { user } }) =>
  isSuperAdminUser(user) || sitesWithRole(user).length > 0;

const createOnSites =
  (roles: readonly SiteRole[]): Access =>
  ({ req: { user }, data }) => {
    if (isSuperAdminUser(user)) return true;
    const allowed = sitesWithRole(user, roles);
    if (!allowed.length) return false;
    const site = idOf(data?.site);
    // No site yet (admin "create new" screen): allowed if the user may create on some site.
    return site === null ? true : allowed.some((id) => sameId(id, site));
  };

/**
 * Update/delete are always a query on the stored document's site, never a check of the
 * incoming data: a user must not be able to touch another site's document by sending a
 * `site` they do have access to.
 */
const onSites =
  (roles: readonly SiteRole[]): Access =>
  ({ req: { user } }) => {
    if (isSuperAdminUser(user)) return true;
    const allowed = sitesWithRole(user, roles);
    if (!allowed.length) return false;
    return { site: { in: allowed } } satisfies Where;
  };

export const contentAccess = {
  create: createOnSites(EDIT_ROLES),
  update: onSites(EDIT_ROLES),
  delete: onSites(ADMIN_ROLES),
};

/**
 * Saved sections (studio-admin.md §19.2): editors save and rename; site-admins delete any, and
 * an editor may delete the ones they saved. Always a query on the stored document.
 */
export const savedSectionAccess = {
  create: createOnSites(EDIT_ROLES),
  update: onSites(EDIT_ROLES),
  delete: (({ req: { user } }) => {
    if (isSuperAdminUser(user)) return true;
    const admin = sitesWithRole(user, ADMIN_ROLES);
    const edit = sitesWithRole(user, EDIT_ROLES);
    const id = asUser(user)?.id;
    const own: Where[] =
      edit.length && id !== undefined
        ? [{ and: [{ site: { in: edit } }, { savedBy: { equals: id } }] }]
        : [];
    const any: Where[] = admin.length ? [{ site: { in: admin } }] : [];
    const rules = [...any, ...own];
    return rules.length ? ({ or: rules } satisfies Where) : false;
  }) satisfies Access,
};

/** Site settings and redirects of a site: site-admins only (editors may read). */
export const siteAdminAccess = {
  create: createOnSites(ADMIN_ROLES),
  update: onSites(ADMIN_ROLES),
  delete: onSites(ADMIN_ROLES),
};

/** Sites collection: super-admins manage; site-admins may edit their own site's record. */
export const siteRecordUpdate: Access = ({ req: { user } }) => {
  if (isSuperAdminUser(user)) return true;
  const allowed = sitesWithRole(user, ADMIN_ROLES);
  return allowed.length ? { id: { in: allowed } } : false;
};

/** Users: super-admins see and edit everyone; others only themselves. */
export const superAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (isSuperAdminUser(user)) return true;
  return { id: { equals: user.id } };
};

export const superAdminField: FieldAccess = ({ req: { user } }) => isSuperAdminUser(user);

/**
 * A field only site-admins (of the document's site) and super-admins may set, such as a page's
 * head code, which runs on the live site. Others may read it; a value they send is ignored.
 */
export const siteAdminField: FieldAccess = ({ req: { user }, doc, data }) => {
  if (isSuperAdminUser(user)) return true;
  const site = idOf((doc as { site?: unknown } | undefined)?.site ?? data?.site);
  if (site === null) return false;
  return sitesWithRole(user, ADMIN_ROLES).some((id) => String(id) === String(site));
};
