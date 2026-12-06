import type { NextRequest } from 'next/server';

import { getEnv } from '@/env';

/**
 * Serves remote images from the site's own origin, with long browser caching. Only fetches from
 * the CMS and the hosts in IMAGE_PROXY_HOSTS, so it cannot be used as an open proxy.
 */
const allowedHosts = (): Set<string> => {
  const env = getEnv();
  return new Set([new URL(env.CMS_URL).host.toLowerCase(), ...env.IMAGE_PROXY_HOSTS]);
};

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('url');
  if (!raw) return new Response('Missing URL', { status: 400 });

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return new Response('Invalid URL', { status: 400 });
  }
  if (!['http:', 'https:'].includes(url.protocol) || !allowedHosts().has(url.host.toLowerCase())) {
    return new Response('Host not allowed', { status: 403 });
  }

  try {
    const res = await fetch(url, { redirect: 'error' });
    const type = res.headers.get('content-type') ?? '';
    if (!res.ok)
      return new Response(`Failed to fetch image: ${res.statusText}`, { status: res.status });
    if (!type.startsWith('image/')) return new Response('Not an image', { status: 415 });

    return new Response(await res.arrayBuffer(), {
      headers: {
        'Content-Type': type,
        'Cache-Control': 'public, max-age=31536000',
        'CDN-Cache-Control': 'no-store',
        Vary: 'url',
      },
    });
  } catch (error) {
    console.error('[proxy-image]', error);
    return new Response('Bad gateway', { status: 502 });
  }
}
