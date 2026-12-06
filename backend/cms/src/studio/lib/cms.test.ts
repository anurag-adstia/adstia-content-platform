import { beforeEach, describe, expect, it, vi } from 'vitest';

const jar = new Map<string, string>();
const clients: { baseUrl: string; authorization?: string }[] = [];

vi.mock('server-only', () => ({}));
vi.mock('@payload-config', () => ({
  default: Promise.resolve({ cookiePrefix: 'payload', routes: { admin: '/admin' } }),
}));
vi.mock('@/env', () => ({ env: { CMS_PUBLIC_URL: 'http://cms.test' } }));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
  }),
}));
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));
vi.mock('@adstia/sdk', () => ({
  createStudioClient: (options: { baseUrl: string; authorization?: string }) => {
    clients.push(options);
    return {
      me: async () =>
        options.authorization === 'JWT good' ? { id: 1, email: 'e@example.com' } : null,
    };
  },
}));

const { actionEditor, requireEditor } = await import('./cms');

beforeEach(() => {
  jar.clear();
  clients.length = 0;
});

describe('the studio inside Payload: who is signed in', () => {
  it('sends a visitor without Payload’s cookie to Payload’s login, then back', async () => {
    await expect(requireEditor('/admin/studio')).rejects.toThrow(
      'redirect /admin/login?redirect=%2Fadmin%2Fstudio',
    );
  });

  it('sends a visitor whose token the CMS refuses to the login too', async () => {
    jar.set('payload-token', 'stale');
    await expect(requireEditor('/admin/studio/sites/a?x=1')).rejects.toThrow(
      'redirect /admin/login?redirect=%2Fadmin%2Fstudio%2Fsites%2Fa%3Fx%3D1',
    );
  });

  it('acts as the editor who holds Payload’s admin cookie', async () => {
    jar.set('payload-token', 'good');
    const editor = await requireEditor('/admin/studio');
    expect(editor.user).toMatchObject({ id: 1 });
    expect(clients.at(-1)).toEqual({ baseUrl: 'http://cms.test', authorization: 'JWT good' });
  });

  it('gives Server Actions no client when signed out', async () => {
    expect(await actionEditor()).toBeNull();
    jar.set('payload-token', 'good');
    expect(await actionEditor()).not.toBeNull();
  });
});
