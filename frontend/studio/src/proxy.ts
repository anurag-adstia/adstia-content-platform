import { createStudioClient } from '@adstia/sdk';
import { NextResponse, type NextRequest } from 'next/server';

import { getEnv } from '@/env';
import { SESSION_COOKIE, sessionCookieOptions, tokenState } from '@/lib/session-token';

/**
 * Runs before every studio page (not /login):
 * - signed out, or the token has expired: to /login, then back here;
 * - token close to expiry: refresh it through Payload and pass the new one on, to this request's
 *   pages (request cookie) and to the browser (response cookie).
 * Whether the token is genuine is checked by the CMS on every call, not here.
 */
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const state = tokenState(token);
  if (state === 'valid') return NextResponse.next();

  if (state === 'refresh') {
    const env = getEnv();
    const refreshed = await createStudioClient({
      baseUrl: env.CMS_URL,
      authorization: `JWT ${token}`,
    })
      .refresh()
      .catch(() => null);
    if (refreshed) {
      request.cookies.set(SESSION_COOKIE, refreshed.token);
      const response = NextResponse.next({ request: { headers: request.headers } });
      response.cookies.set(
        SESSION_COOKIE,
        refreshed.token,
        sessionCookieOptions(refreshed.exp, env.NODE_ENV === 'production'),
      );
      return response;
    }
    // The CMS is unreachable or refused: keep the current token until it really expires.
    return NextResponse.next();
  }

  const login = new URL('/login', request.url);
  login.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  const response = NextResponse.redirect(login);
  if (state === 'expired') response.cookies.delete(SESSION_COOKIE);
  return response;
}

export const config = {
  // Pages only: not Next internals, files with an extension, or the login page itself.
  matcher: ['/((?!_next/|login|.*\\.[a-zA-Z0-9]+$).*)'],
};
