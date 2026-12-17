import { describe, expect, it } from 'vitest';

import { defaultRobotsTxt, robotsTxt } from '../../src/lib/content/robots';

const ORIGIN = 'https://example.com';

describe('robotsTxt', () => {
  it('serves the default rules when the settings leave it empty', () => {
    expect(robotsTxt(null, ORIGIN)).toBe(defaultRobotsTxt(ORIGIN));
    expect(robotsTxt('  \n ', ORIGIN)).toBe(defaultRobotsTxt(ORIGIN));
  });

  it('keeps the text Next produced for the old robots.ts', () => {
    expect(defaultRobotsTxt(ORIGIN)).toBe(
      'User-Agent: *\nAllow: /\n\nUser-Agent: AhrefsBot\nUser-Agent: AhrefsSiteAudit\n' +
        'User-Agent: Caliperbot\nUser-Agent: DotBot\nUser-Agent: HubSpot\nUser-Agent: MJ12bot\n' +
        'User-Agent: rogerbot\nUser-Agent: SemrushBot\nCrawl-delay: 5\n\n' +
        `Host: ${ORIGIN}\nSitemap: ${ORIGIN}/sitemap.xml\n`,
    );
  });

  it('serves custom text with the sitemap line added', () => {
    expect(robotsTxt('User-agent: *\r\nDisallow: /test\r\n', ORIGIN)).toBe(
      `User-agent: *\nDisallow: /test\n\nSitemap: ${ORIGIN}/sitemap.xml\n`,
    );
  });

  it('keeps a sitemap line the text already has', () => {
    const text = 'User-agent: *\nAllow: /\nsitemap: https://cdn.example.com/map.xml';
    expect(robotsTxt(text, ORIGIN)).toBe(`${text}\n`);
  });
});
