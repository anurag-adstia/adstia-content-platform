import { beforeEach, describe, expect, it, vi } from 'vitest';

/** The request's cookie, as Payload's admin sets it; Payload decides whose it is. */
let cookie: string | undefined;
const users: Record<string, { id: number; email: string; collection: string }> = {
  'payload-token=good': { id: 1, email: 'e@example.com', collection: 'users' },
};
const acting: unknown[] = [];

vi.mock('server-only', () => ({}));
vi.mock('@payload-config', () => ({
  default: Promise.resolve({ routes: { admin: '/admin' } }),
}));
vi.mock('next/headers', () => ({
  headers: async () => new Headers(cookie ? { cookie } : {}),
}));
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));
vi.mock('payload', () => ({
  getPayload: async () => ({
    auth: async ({ headers }: { headers: Headers }) => ({
      user: users[headers.get('cookie') ?? ''] ?? null,
    }),
  }),
}));
vi.mock('@/studio/lib/local', () => ({
  studioAs: (_payload: unknown, user: unknown) => {
    acting.push(user);
    return { actingAs: user };
  },
}));

const { actionEditor, requireEditor } = await import('./cms');

beforeEach(() => {
  cookie = undefined;
  acting.length = 0;
});

describe('the studio inside Payload: who is signed in', () => {
  it('sends a visitor without Payload’s cookie to Payload’s login, then back', async () => {
    await expect(requireEditor('/admin/studio')).rejects.toThrow(
      'redirect /admin/login?redirect=%2Fadmin%2Fstudio',
    );
  });

  it('sends a visitor whose token Payload refuses to the login too', async () => {
    cookie = 'payload-token=stale';
    await expect(requireEditor('/admin/studio/sites/a?x=1')).rejects.toThrow(
      'redirect /admin/login?redirect=%2Fadmin%2Fstudio%2Fsites%2Fa%3Fx%3D1',
    );
  });

  it('acts as the editor Payload finds for the request’s cookie', async () => {
    cookie = 'payload-token=good';
    const editor = await requireEditor('/admin/studio');
    expect(editor.user).toMatchObject({ id: 1 });
    expect(acting.at(-1)).toMatchObject({ id: 1, collection: 'users' });
  });

  it('gives Server Actions nothing to act with when signed out', async () => {
    expect(await actionEditor()).toBeNull();
    cookie = 'payload-token=good';
    expect(await actionEditor()).toEqual({ actingAs: users['payload-token=good'] });
  });
});
