import type { PayloadRequest } from 'payload';
import { describe, expect, it } from 'vitest';
import { contentAccess, isSuperAdminUser, sitesWithRole, siteRecordUpdate } from './roles';

const user = (role: string, sites: { site: number; role: string }[] = []) =>
  ({ collection: 'users', id: 1, role, sites }) as unknown as PayloadRequest['user'];

const args = (u: PayloadRequest['user'], data?: Record<string, unknown>) =>
  ({ req: { user: u } as PayloadRequest, data }) as Parameters<typeof contentAccess.create>[0];

describe('roles', () => {
  const editorOn1 = user('member', [
    { site: 1, role: 'editor' },
    { site: 2, role: 'reviewer' },
  ]);

  it('lists the sites where a user has a role', () => {
    expect(sitesWithRole(editorOn1)).toEqual([1, 2]);
    expect(sitesWithRole(editorOn1, ['editor'])).toEqual([1]);
    expect(isSuperAdminUser(editorOn1)).toBe(false);
  });

  it('lets editors create only on sites where they edit', () => {
    expect(contentAccess.create(args(editorOn1, { site: 1 }))).toBe(true);
    expect(contentAccess.create(args(editorOn1, { site: 2 }))).toBe(false);
    expect(contentAccess.create(args(user('member'), { site: 1 }))).toBe(false);
  });

  it('scopes updates to the stored site, ignoring the incoming data', () => {
    expect(contentAccess.update(args(editorOn1, { site: 2 }))).toEqual({ site: { in: [1] } });
  });

  it('lets only site-admins delete', () => {
    expect(contentAccess.delete(args(editorOn1))).toBe(false);
    expect(contentAccess.delete(args(user('member', [{ site: 3, role: 'site-admin' }])))).toEqual({
      site: { in: [3] },
    });
  });

  it('gives super-admins everything', () => {
    const superAdmin = user('super-admin');
    expect(contentAccess.update(args(superAdmin))).toBe(true);
    expect(siteRecordUpdate(args(superAdmin))).toBe(true);
  });
});
