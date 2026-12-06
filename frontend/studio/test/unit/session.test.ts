import { describe, expect, it } from 'vitest';

import {
  REFRESH_WITHIN_SECONDS,
  safeNextPath,
  sessionCookieOptions,
  tokenExpiry,
  tokenState,
} from '@/lib/session-token';

const jwt = (claims: unknown) =>
  `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.sig`;

const NOW = 1_800_000_000_000;
const seconds = NOW / 1000;

describe('session token', () => {
  it('reads the expiry of a JWT, and nothing from anything else', () => {
    expect(tokenExpiry(jwt({ exp: 123 }))).toBe(123);
    for (const bad of [undefined, null, '', 'abc', 'a.!!!.c', jwt({ exp: '1' }), jwt({})]) {
      expect(tokenExpiry(bad)).toBeNull();
    }
  });

  it('says when to sign in again, refresh, or go on', () => {
    expect(tokenState(undefined, NOW)).toBe('missing');
    expect(tokenState('garbage', NOW)).toBe('expired');
    expect(tokenState(jwt({ exp: seconds - 1 }), NOW)).toBe('expired');
    expect(tokenState(jwt({ exp: seconds + 60 }), NOW)).toBe('refresh');
    expect(tokenState(jwt({ exp: seconds + REFRESH_WITHIN_SECONDS + 1 }), NOW)).toBe('valid');
  });

  it('keeps the cookie from scripts and expires it with the token', () => {
    expect(sessionCookieOptions(seconds + 600, true, NOW)).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/',
      maxAge: 600,
    });
    expect(sessionCookieOptions(seconds - 5, false, NOW).maxAge).toBe(0);
  });
});

describe('safeNextPath', () => {
  it('keeps paths on the studio', () => {
    expect(safeNextPath('/pages/7')).toBe('/pages/7');
    expect(safeNextPath('/?q=1')).toBe('/?q=1');
  });

  it('refuses other sites and odd values', () => {
    for (const bad of [
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      'pages/7',
      '/x\n',
      undefined,
      ['/a'],
      '/login',
      '/login?next=/x',
    ]) {
      expect(safeNextPath(bad)).toBe('/');
    }
  });
});
