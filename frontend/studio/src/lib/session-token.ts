/**
 * The studio's session cookie holds the editor's Payload JWT (docs/architecture/studio.md §8,
 * milestone 2). These helpers only read the token's expiry, to know when to refresh it; the CMS
 * verifies the token on every call, so nothing here is trusted for access.
 */
export const SESSION_COOKIE = 'studio_session';

/** Refresh the token when less than this is left (seconds). */
export const REFRESH_WITHIN_SECONDS = 15 * 60;

/** The `exp` claim (Unix seconds) of a JWT, or null if it is not a readable JWT. */
export function tokenExpiry(token: string | undefined | null): number | null {
  const payload = token?.split('.')[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      exp?: unknown;
    };
    return typeof claims.exp === 'number' && Number.isFinite(claims.exp) ? claims.exp : null;
  } catch {
    return null;
  }
}

export type TokenState = 'missing' | 'expired' | 'refresh' | 'valid';

/** What to do with a session token at `now` (milliseconds). */
export function tokenState(token: string | undefined | null, now = Date.now()): TokenState {
  if (!token) return 'missing';
  const exp = tokenExpiry(token);
  const left = exp === null ? -1 : exp - now / 1000;
  if (left <= 0) return 'expired';
  return left < REFRESH_WITHIN_SECONDS ? 'refresh' : 'valid';
}

/** Cookie options for a token that expires at `exp` (Unix seconds). */
export const sessionCookieOptions = (exp: number, production: boolean, now = Date.now()) => ({
  httpOnly: true,
  // Lax, not Strict: a link to the studio from email or Slack must arrive signed in. Cross-site
  // posts are still refused: Server Actions only accept same-origin requests.
  sameSite: 'lax' as const,
  secure: production,
  path: '/',
  maxAge: Math.max(0, Math.floor(exp - now / 1000)),
});

/**
 * Where to go after logging in: a path on the studio itself, never another site
 * ("//evil.example" and "/\evil.example" are other sites to a browser).
 */
export function safeNextPath(next: unknown): string {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//')) return '/';
  if (next.includes('\\') || [...next].some((char) => char.charCodeAt(0) < 0x20)) return '/';
  return next === '/login' || next.startsWith('/login?') ? '/' : next;
}
