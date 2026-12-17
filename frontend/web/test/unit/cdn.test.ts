import { describe, expect, it } from 'vitest';

import { edgeCacheControl } from '@/lib/cdn';

const on = { seconds: 10, staleSeconds: 20 };
const request = (url: string, method = 'GET') => ({
  method,
  nextUrl: new URL(url, 'https://site.example'),
});

describe('edgeCacheControl', () => {
  it('lets CDNs keep public pages briefly, and browsers always ask', () => {
    expect(edgeCacheControl(request('/car-insurance'), on)).toBe(
      'public, max-age=0, s-maxage=10, stale-while-revalidate=20, stale-if-error=86400',
    );
    expect(edgeCacheControl(request('/?utm_source=x', 'HEAD'), on)).toContain('s-maxage=10');
  });

  it('never shares studio previews', () => {
    expect(edgeCacheControl(request('/a?studio-preview=t'), on)).toBeNull();
  });

  it('leaves other methods alone, and is off at 0 seconds', () => {
    expect(edgeCacheControl(request('/a', 'POST'), on)).toBeNull();
    expect(edgeCacheControl(request('/a'), { seconds: 0, staleSeconds: 20 })).toBeNull();
  });
});
